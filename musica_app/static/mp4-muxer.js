/**
 * MUSICA | MP4 muxer
 * Packs WebCodecs H.264 + AAC/Opus chunks into a fast-start .mp4 (moov before mdat),
 * so the file streams, scrubs and uploads everywhere without a transcode.
 */

const te = new TextEncoder();

function concat(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
const u8 = (...v) => Uint8Array.from(v, (x) => x & 255);
const u16 = (...v) => concat(v.map((x) => u8(x >> 8, x)));
const u32 = (...v) => {
  const b = new Uint8Array(v.length * 4);
  const d = new DataView(b.buffer);
  v.forEach((x, i) => d.setUint32(i * 4, x >>> 0));
  return b;
};
const i32 = (...v) => u32(...v.map((x) => x | 0));
const box = (type, ...parts) => {
  const body = concat(parts);
  return concat([u32(body.length + 8), te.encode(type), body]);
};
const full = (type, version, flags, ...parts) => box(type, u32((version << 24) | flags), ...parts);
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

const MOVIE_SCALE = 1000;
const VIDEO_SCALE = 90000;

function bytes(source) {
  if (!source) return null;
  return source instanceof ArrayBuffer ? new Uint8Array(source.slice(0)) : new Uint8Array(source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength));
}

/** Run-length table of [count, value] pairs. */
function rle(values) {
  const out = [];
  for (const v of values) {
    const last = out[out.length - 1];
    if (last && last[1] === v) last[0]++;
    else out.push([1, v]);
  }
  return out;
}

export class MP4Muxer {
  /** @param {{ width: number, height: number, fps: number, audio?: { codec: 'aac'|'opus', sampleRate: number, channels: number } | null }} o */
  constructor({ width, height, fps, audio = null }) {
    this.width = width;
    this.height = height;
    this.fps = fps;
    this.audioInfo = audio;
    this.video = [];
    this.audio = [];
    this.avcC = null;
    this.audioConfig = null;
  }

  addVideoChunk(chunk, meta) {
    if (meta?.decoderConfig?.description) this.avcC ||= bytes(meta.decoderConfig.description);
    const data = new Uint8Array(chunk.byteLength);
    chunk.copyTo(data);
    this.video.push({ data, pts: chunk.timestamp, key: chunk.type === 'key' });
  }

  addAudioChunk(chunk, meta) {
    if (meta?.decoderConfig?.description) this.audioConfig ||= bytes(meta.decoderConfig.description);
    const data = new Uint8Array(chunk.byteLength);
    chunk.copyTo(data);
    this.audio.push({ data, pts: chunk.timestamp, duration: chunk.duration || 0 });
  }

  _videoEntry() {
    if (!this.avcC) throw new Error('The encoder did not provide an H.264 configuration');
    return box('avc1', new Uint8Array(6), u16(1), new Uint8Array(16), u16(this.width, this.height), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff),
      box('avcC', this.avcC),
      box('colr', te.encode('nclx'), u16(1, 1, 1), u8(0)),
      box('pasp', u32(1, 1)));
  }

  _audioEntry() {
    const { codec, sampleRate, channels } = this.audioInfo;
    const head = [new Uint8Array(6), u16(1), new Uint8Array(8), u16(channels, 16, 0, 0), u32(sampleRate * 65536)];
    if (codec === 'opus') {
      const d = this.audioConfig;
      // OpusHead stores these little-endian; dOps wants big-endian.
      const isHead = d && d.length >= 19;
      const skip = isHead ? d[10] | (d[11] << 8) : 312;
      return box('Opus', ...head, box('dOps', u8(0, channels), u16(skip), u32(sampleRate), u16(0), u8(0)));
    }
    const freq = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000].indexOf(sampleRate);
    const asc = this.audioConfig || u8((2 << 3) | (freq >> 1), ((freq & 1) << 7) | (channels << 3));
    const desc = (tag, ...p) => {
      const body = concat(p);
      return concat([u8(tag, 0x80, 0x80, 0x80, body.length), body]);
    };
    return box('mp4a', ...head, full('esds', 0, 0, desc(3, u16(2), u8(0), desc(4, u8(0x40, 0x15, 0, 0, 0), u32(256000, 192000), desc(5, asc)), desc(6, u8(2)))));
  }

  _track({ id, scale, samples, durations, offsets, handler, header, entry, chunks, keys, mediaTime, dims }) {
    const media = durations.reduce((a, b) => a + b, 0);
    const shown = Math.round(((media - mediaTime) / scale) * MOVIE_SCALE);
    const stts = rle(durations);
    const stbl = [
      full('stsd', 0, 0, u32(1), entry),
      full('stts', 0, 0, u32(stts.length), u32(...stts.flat())),
    ];
    if (offsets?.some((o) => o)) {
      const c = rle(offsets);
      stbl.push(full('ctts', 1, 0, u32(c.length), i32(...c.flat())));
    }
    if (keys) stbl.push(full('stss', 0, 0, u32(keys.length), u32(...keys)));
    const runs = [];
    chunks.forEach((c, i) => {
      if (!runs.length || runs[runs.length - 1][1] !== c.count) runs.push([i + 1, c.count, 1]);
    });
    const sizes = new Uint8Array(samples.length * 4);
    const sv = new DataView(sizes.buffer);
    samples.forEach((s, i) => sv.setUint32(i * 4, s.data.length));
    stbl.push(
      full('stsc', 0, 0, u32(runs.length), u32(...runs.flat())),
      full('stsz', 0, 0, u32(0, samples.length), sizes),
      full('stco', 0, 0, u32(chunks.length), u32(...chunks.map((c) => c.offset))),
    );
    const isVideo = handler === 'vide';
    return {
      duration: shown,
      data: box('trak',
        full('tkhd', 0, 3, u32(0, 0, id, 0, shown, 0, 0), u16(0, 0, isVideo ? 0 : 0x100, 0), MATRIX, u32(dims[0] * 65536, dims[1] * 65536)),
        box('edts', full('elst', 0, 0, u32(1, shown), i32(mediaTime), u32(0x10000))),
        box('mdia',
          full('mdhd', 0, 0, u32(0, 0, scale, media), u16(0x55c4, 0)),
          full('hdlr', 0, 0, u32(0), te.encode(handler), new Uint8Array(12), te.encode('MUSICA\0')),
          box('minf', header, box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), box('stbl', ...stbl)))),
    };
  }

  finalize() {
    if (!this.video.length) throw new Error('No video frames were encoded');
    // Chunks arrive in decode order. Presentation order gives the decode clock.
    const sorted = this.video.map((v) => v.pts).sort((a, b) => a - b);
    const t0 = sorted[0];
    const ticks = (us) => Math.round(((us - t0) / 1e6) * VIDEO_SCALE);
    const dts = sorted.map(ticks);
    const frame = Math.round(VIDEO_SCALE / this.fps);
    const vDur = dts.map((d, i) => (i + 1 < dts.length ? dts[i + 1] - d : frame));
    let offsets = this.video.map((v, i) => ticks(v.pts) - dts[i]);
    const shift = Math.max(0, -Math.min(...offsets.slice(0, 64), 0), offsets.reduce((m, o) => Math.max(m, -o), 0));
    offsets = offsets.map((o) => o + shift);

    const tracks = [{ samples: this.video, scale: VIDEO_SCALE, durations: vDur, kind: 'v' }];
    if (this.audio.length && this.audioInfo) {
      const sr = this.audioInfo.sampleRate;
      const nominal = this.audioInfo.codec === 'aac' ? 1024 : 960;
      tracks.push({ samples: this.audio, scale: sr, durations: this.audio.map((a) => (this.audioInfo.codec === 'opus' && a.duration ? Math.round((a.duration / 1e6) * sr) : nominal)), kind: 'a' });
    }

    // Interleave in half-second groups.
    const order = [];
    for (const t of tracks) {
      t.chunks = [];
      let time = 0;
      let group = null;
      t.samples.forEach((s, i) => {
        const slot = Math.floor((time / t.scale) * 2);
        if (!group || group.slot !== slot) {
          group = { slot, count: 0, first: i, size: 0, track: t, offset: 0 };
          t.chunks.push(group);
          order.push(group);
        }
        group.count++;
        group.size += s.data.length;
        time += t.durations[i];
      });
    }
    order.sort((a, b) => a.slot - b.slot || (a.track.kind === 'v' ? -1 : 1));

    const ftyp = box('ftyp', te.encode('isom'), u32(0x200), te.encode('isomiso2avc1mp41'));
    const build = (base) => {
      let o = base;
      for (const c of order) {
        c.offset = o;
        o += c.size;
      }
      const v = this._track({
        id: 1, scale: VIDEO_SCALE, samples: this.video, durations: vDur, offsets, handler: 'vide', header: full('vmhd', 0, 1, new Uint8Array(8)), entry: this._videoEntry(),
        chunks: tracks[0].chunks, keys: this.video.flatMap((s, i) => (s.key ? [i + 1] : [])), mediaTime: shift, dims: [this.width, this.height],
      });
      const parts = [v];
      if (tracks[1]) {
        const d = this.audioConfig;
        const skip = this.audioInfo.codec === 'opus' ? (d && d.length >= 19 ? d[10] | (d[11] << 8) : 312) : 0;
        parts.push(this._track({
          id: 2, scale: tracks[1].scale, samples: this.audio, durations: tracks[1].durations, handler: 'soun', header: full('smhd', 0, 0, u32(0)), entry: this._audioEntry(),
          chunks: tracks[1].chunks, mediaTime: skip, dims: [0, 0],
        }));
      }
      const duration = Math.max(...parts.map((p) => p.duration));
      return box('moov', full('mvhd', 0, 0, u32(0, 0, MOVIE_SCALE, duration, 0x10000), u16(0x100, 0), u32(0, 0), MATRIX, new Uint8Array(24), u32(parts.length + 1)), ...parts.map((p) => p.data));
    };
    const size = order.reduce((n, c) => n + c.size, 0);
    if (size > 0xf0000000) throw new Error('This export is larger than 4 GB. Lower the quality or shorten the clip.');
    const moov = build(ftyp.length + build(0).length + 8);
    const parts = [ftyp, moov, concat([u32(size + 8), te.encode('mdat')])];
    for (const c of order) for (let i = 0; i < c.count; i++) parts.push(c.track.samples[c.first + i].data);
    return new Blob(parts, { type: 'video/mp4' });
  }
}
