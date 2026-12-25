/**
 * MUSICA | GIF encoder
 * One global palette (median cut over sampled frames), ordered dithering and LZW.
 */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v / 16 - 0.47) * 9);

/** Median cut over 15-bit colours. @param {Uint8ClampedArray[]} frames */
export function buildPalette(frames, size = 255) {
  const hist = new Uint32Array(32768);
  for (const d of frames) for (let i = 0; i < d.length; i += 16) hist[((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)]++;
  const cols = [];
  for (let c = 0; c < 32768; c++) if (hist[c]) cols.push([(c >> 10) & 31, (c >> 5) & 31, c & 31, hist[c]]);
  const measure = (list) => {
    let best = 0;
    let axis = 0;
    for (let a = 0; a < 3; a++) {
      let lo = 31;
      let hi = 0;
      for (const c of list) {
        if (c[a] < lo) lo = c[a];
        if (c[a] > hi) hi = c[a];
      }
      if (hi - lo > best) {
        best = hi - lo;
        axis = a;
      }
    }
    const n = list.reduce((s, c) => s + c[3], 0);
    return { list, axis, score: best * Math.pow(n, 0.4) };
  };
  const boxes = [measure(cols.length ? cols : [[0, 0, 0, 1]])];
  while (boxes.length < size) {
    let bi = -1;
    for (let i = 0; i < boxes.length; i++) if (boxes[i].list.length > 1 && (bi < 0 || boxes[i].score > boxes[bi].score)) bi = i;
    if (bi < 0) break;
    const { list, axis } = boxes[bi];
    list.sort((a, b) => a[axis] - b[axis]);
    const half = list.reduce((s, c) => s + c[3], 0) / 2;
    let k = 0;
    for (let acc = 0; k < list.length - 1 && acc < half; k++) acc += list[k][3];
    k = Math.max(1, Math.min(list.length - 1, k));
    boxes.splice(bi, 1, measure(list.slice(0, k)), measure(list.slice(k)));
  }
  return boxes.map(({ list }) => {
    const n = list.reduce((s, c) => s + c[3], 0);
    return [0, 1, 2].map((a) => Math.round((list.reduce((s, c) => s + c[a] * c[3], 0) / n) * 8.226));
  });
}

function lzw(indices, out) {
  const minBits = 8;
  out.push(minBits);
  let block = [];
  let acc = 0;
  let bits = 0;
  const flush = () => {
    if (block.length) out.push(block.length, ...block);
    block = [];
  };
  const emit = (code, width) => {
    acc |= code << bits;
    bits += width;
    while (bits >= 8) {
      block.push(acc & 255);
      acc >>>= 8;
      bits -= 8;
      if (block.length === 255) flush();
    }
  };
  const CLEAR = 256;
  let width = 9;
  let next = 258;
  let dict = new Map();
  emit(CLEAR, width);
  let cur = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const key = (cur << 8) | indices[i];
    const hit = dict.get(key);
    if (hit !== undefined) {
      cur = hit;
      continue;
    }
    emit(cur, width);
    if (next === 4096) {
      emit(CLEAR, width);
      width = 9;
      next = 258;
      dict = new Map();
    } else {
      if (next === 1 << width) width++;
      dict.set(key, next++);
    }
    cur = indices[i];
  }
  emit(cur, width);
  emit(257, width);
  if (bits) block.push(acc & 255);
  flush();
  out.push(0);
}

export class GifEncoder {
  constructor(width, height, fps, palette) {
    this.w = width;
    this.h = height;
    this.delay = Math.max(2, Math.round(100 / fps));
    this.lut = new Int16Array(32768).fill(-1);
    this.palette = palette;
    const table = new Uint8Array(768);
    palette.forEach((c, i) => table.set(c.map((v) => Math.min(255, v)), i * 3));
    const word = (v) => [v & 255, v >> 8];
    this.parts = [
      new TextEncoder().encode('GIF89a'), Uint8Array.from([...word(width), ...word(height), 0xf7, 0, 0]), table,
      Uint8Array.from([0x21, 0xff, 11, ...new TextEncoder().encode('NETSCAPE2.0'), 3, 1, 0, 0, 0]),
    ];
  }

  _nearest(k) {
    const r = ((k >> 10) & 31) * 8.226;
    const g = ((k >> 5) & 31) * 8.226;
    const b = (k & 31) * 8.226;
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < this.palette.length; i++) {
      const p = this.palette[i];
      const d = (p[0] - r) ** 2 * 0.3 + (p[1] - g) ** 2 * 0.59 + (p[2] - b) ** 2 * 0.11;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    this.lut[k] = best;
    return best;
  }

  addFrame(data) {
    const { w, h, lut } = this;
    const idx = new Uint8Array(w * h);
    const q = (v) => (v < 0 ? 0 : v > 255 ? 31 : v >> 3);
    for (let y = 0, i = 0, p = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++, p += 4) {
        const d = BAYER[(y & 3) * 4 + (x & 3)];
        const k = (q(data[p] + d) << 10) | (q(data[p + 1] + d) << 5) | q(data[p + 2] + d);
        idx[i] = lut[k] >= 0 ? lut[k] : this._nearest(k);
      }
    }
    const word = (v) => [v & 255, v >> 8];
    const out = [0x21, 0xf9, 4, 4, ...word(this.delay), 0, 0, 0x2c, 0, 0, 0, 0, ...word(w), ...word(h), 0];
    lzw(idx, out);
    this.parts.push(Uint8Array.from(out));
  }

  finalize() {
    return new Blob([...this.parts, Uint8Array.of(0x3b)], { type: 'image/gif' });
  }
}
