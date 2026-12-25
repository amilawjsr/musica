/**
 * MUSICA | Song analysis (pure DSP, no DOM)
 *
 * Runs once per track, normally inside analysis-worker.js. The result is a
 * frame-accurate feature timeline that both the live preview and the exporter
 * read from, so an exported video always matches what was on screen.
 */

export const BANDS = 96;
export const F_MIN = 30;
export const F_MAX = 16000;

/** Audio dimensions a visual can react to. `id` doubles as the sample key. */
export const SOURCES = [
  { id: 'beat', name: 'Beat', detail: 'Tempo-locked pulse' },
  { id: 'subBass', name: 'Kick', detail: '25–90 Hz' },
  { id: 'bass', name: 'Bass', detail: '60–250 Hz' },
  { id: 'mid', name: 'Vocals', detail: '300 Hz–2.5 kHz' },
  { id: 'high', name: 'Treble', detail: '4–16 kHz' },
  { id: 'energy', name: 'Loudness', detail: 'Overall level' },
  { id: 'transient', name: 'Attack', detail: 'Snares and onsets' },
  { id: 'pitch', name: 'Pitch', detail: 'Melody height' },
  { id: 'centroid', name: 'Brightness', detail: 'Tonal colour' },
  { id: 'spread', name: 'Density', detail: 'Harmonic width' },
];

const FEATURE_KEYS = ['subBass', 'bass', 'mid', 'high', 'energy', 'transient', 'pitch', 'centroid', 'spread'];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** In-place radix-2 complex FFT with precomputed tables. */
export class FFT {
  constructor(n) {
    this.n = n;
    this.cos = new Float32Array(n / 2);
    this.sin = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      this.cos[i] = Math.cos((2 * Math.PI * i) / n);
      this.sin[i] = -Math.sin((2 * Math.PI * i) / n);
    }
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
      this.rev[i] = r;
    }
  }

  transform(re, im) {
    const { n, cos, sin, rev } = this;
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j;
          const b = a + half;
          const tr = re[b] * cos[k] - im[b] * sin[k];
          const ti = re[b] * sin[k] + im[b] * cos[k];
          re[b] = re[a] - tr;
          im[b] = im[a] - ti;
          re[a] += tr;
          im[a] += ti;
        }
      }
    }
  }
}

/** Fractional FFT-bin edges of each log-spaced band. */
export function bandEdges(sampleRate, fftSize) {
  const hzPerBin = sampleRate / fftSize;
  const top = Math.min(F_MAX, sampleRate * 0.48);
  const edges = new Float32Array(BANDS + 1);
  for (let b = 0; b <= BANDS; b++) edges[b] = (F_MIN * Math.pow(top / F_MIN, b / BANDS)) / hzPerBin;
  return edges;
}

/** Index of the band containing a frequency. */
export function bandForHz(hz) {
  return clamp(Math.round((Math.log(hz / F_MIN) / Math.log(F_MAX / F_MIN)) * BANDS), 0, BANDS - 1);
}

/** Collapse a magnitude spectrum into BANDS tilted dB values. */
export function spectrumToBands(mag, edges, out) {
  for (let b = 0; b < BANDS; b++) {
    const lo = edges[b];
    const hi = edges[b + 1];
    let v;
    if (hi - lo < 1.5) {
      const c = (lo + hi) / 2;
      const i = Math.floor(c);
      const f = c - i;
      v = mag[i] * (1 - f) + mag[i + 1] * f;
    } else {
      let peak = 0;
      let sum = 0;
      let n = 0;
      for (let i = Math.floor(lo); i < hi; i++) {
        const m = mag[i];
        sum += m;
        n++;
        if (m > peak) peak = m;
      }
      v = 0.5 * peak + (0.5 * sum) / n;
    }
    // Music falls off roughly 3-4 dB per octave; tilt so treble stays visible.
    out[b] = 20 * Math.log10(v + 1e-7) + (b / BANDS) * 28;
  }
}

function percentile(values, p) {
  const step = Math.max(1, Math.floor(values.length / 20000));
  const s = [];
  for (let i = 0; i < values.length; i += step) if (Number.isFinite(values[i])) s.push(values[i]);
  s.sort((a, b) => a - b);
  return s.length ? s[clamp(Math.floor(p * (s.length - 1)), 0, s.length - 1)] : 0;
}

/** Fast attack / slow release smoothing, defined in seconds so it is fps independent. */
function smoothEnvelope(arr, fps, attack, release) {
  const a = 1 - Math.exp(-1 / (fps * attack));
  const r = 1 - Math.exp(-1 / (fps * release));
  let v = arr[0] || 0;
  for (let i = 0; i < arr.length; i++) {
    v += (arr[i] - v) * (arr[i] > v ? a : r);
    arr[i] = v;
  }
  return arr;
}

const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

/** Krumhansl-Schmuckler key estimate from a 12-bin chroma vector. */
export function detectKey(chroma) {
  const corr = (profile, shift) => {
    let mx = 0;
    let my = 0;
    for (let i = 0; i < 12; i++) {
      mx += chroma[(i + shift) % 12];
      my += profile[i];
    }
    mx /= 12;
    my /= 12;
    let num = 0;
    let dx = 0;
    let dy = 0;
    for (let i = 0; i < 12; i++) {
      const a = chroma[(i + shift) % 12] - mx;
      const b = profile[i] - my;
      num += a * b;
      dx += a * a;
      dy += b * b;
    }
    return num / Math.sqrt(dx * dy + 1e-12);
  };
  let best = { score: -2, tonic: 0, mode: 'major' };
  for (let s = 0; s < 12; s++) {
    const M = corr(MAJOR, s);
    const m = corr(MINOR, s);
    if (M > best.score) best = { score: M, tonic: s, mode: 'major' };
    if (m > best.score) best = { score: m, tonic: s, mode: 'minor' };
  }
  return { ...best, name: `${NOTES[best.tonic]} ${best.mode}` };
}

/** Tempo from autocorrelation of the onset curve, with a mild prior around 120 BPM. */
export function detectTempo(onset, fps) {
  const n = onset.length;
  if (n < fps * 3) return { bpm: 120, confidence: 0 };
  const maxLag = Math.min(n - 2, Math.ceil((fps * 60 * 4) / 60));
  const ac = new Float32Array(maxLag + 2);
  let zero = 1e-9;
  for (let i = 0; i < n; i++) zero += onset[i] * onset[i];
  for (let lag = 1; lag <= maxLag; lag++) {
    let s = 0;
    for (let i = lag; i < n; i++) s += onset[i] * onset[i - lag];
    ac[lag] = s / zero / (1 - lag / n);
  }
  const at = (lag) => {
    const i = Math.floor(lag);
    return i + 1 > maxLag ? 0 : ac[i] * (1 - (lag - i)) + ac[i + 1] * (lag - i);
  };
  let best = 0;
  let bestBpm = 120;
  for (let bpm = 60; bpm <= 200; bpm += 0.25) {
    const lag = (60 * fps) / bpm;
    const prior = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.8, 2));
    const s = (at(lag) + 0.6 * at(lag * 2) + 0.4 * at(lag * 3) + 0.5 * at(lag * 4)) * prior;
    if (s > best) {
      best = s;
      bestBpm = bpm;
    }
  }
  const rounded = Math.round(bestBpm);
  return { bpm: Math.abs(rounded - bestBpm) <= 0.5 ? rounded : bestBpm, confidence: clamp(best / 1.4, 0, 1) };
}

/** Dynamic-programming beat tracker (Ellis 2007). Returns beat frame indices. */
export function trackBeats(onset, fps, bpm) {
  const n = onset.length;
  const period = (60 * fps) / bpm;
  const score = new Float32Array(n);
  const back = new Int32Array(n).fill(-1);
  const lo = Math.round(period * 0.55);
  const hi = Math.round(period * 1.8);
  const cost = new Float32Array(hi + 1);
  for (let d = lo; d <= hi; d++) cost[d] = -90 * Math.pow(Math.log(d / period), 2);
  for (let i = 0; i < n; i++) {
    let best = -Infinity;
    let arg = -1;
    for (let d = lo; d <= hi && i - d >= 0; d++) {
      const s = score[i - d] + cost[d];
      if (s > best) {
        best = s;
        arg = i - d;
      }
    }
    score[i] = onset[i] + (best > 0 ? best : 0);
    back[i] = best > 0 ? arg : -1;
  }
  let end = Math.max(0, n - Math.ceil(period * 1.2));
  for (let i = end; i < n; i++) if (score[i] > score[end]) end = i;
  const beats = [];
  for (let i = end; i >= 0; i = back[i]) beats.push(i);
  return beats.reverse();
}

/** Split the song into sections where its timbre and level change. */
export function detectSections(frames, fps, bands, energy, downbeats, duration) {
  const hop = Math.max(1, Math.round(fps / 2));
  const count = Math.floor(frames / hop);
  if (count < 24) return [{ start: 0, end: duration, level: 0.5, label: 'Full song' }];
  const DIM = 13;
  const vecs = new Float32Array(count * DIM);
  for (let i = 0; i < count; i++) {
    for (let k = i * hop; k < (i + 1) * hop; k++) {
      for (let b = 0; b < BANDS; b++) vecs[i * DIM + (b >> 3)] += bands[k * BANDS + b] / (255 * 8 * hop);
      vecs[i * DIM + 12] += (energy[k] * 1.6) / hop;
    }
  }
  const K = 14;
  const novelty = new Float32Array(count);
  const dist = (a, b) => {
    let s = 0;
    for (let d = 0; d < DIM; d++) {
      const v = vecs[a * DIM + d] - vecs[b * DIM + d];
      s += v * v;
    }
    return Math.sqrt(s);
  };
  for (let i = K; i < count - K; i++) {
    let cross = 0;
    let within = 0;
    for (let a = 1; a <= K; a += 2) {
      for (let b = 0; b < K; b += 2) {
        cross += dist(i - a, i + b);
        within += 0.5 * (dist(i - a, i - 1 - b) + dist(i + a - 1, i + b));
      }
    }
    novelty[i] = Math.max(0, cross - within);
  }
  let mean = 0;
  for (const v of novelty) mean += v;
  mean /= count;
  const minGap = Math.round(clamp(duration / 14, 7, 20) * 2);
  const picks = [];
  const order = Array.from(novelty.keys()).sort((a, b) => novelty[b] - novelty[a]);
  for (const i of order) {
    if (novelty[i] < mean * 1.35 || picks.length >= 11) break;
    if (i < minGap || i > count - minGap) continue;
    if (picks.every((p) => Math.abs(p - i) >= minGap)) picks.push(i);
  }
  const snap = (t) => {
    let best = t;
    let d = 1.2;
    for (const b of downbeats) if (Math.abs(b - t) < d) { d = Math.abs(b - t); best = b; }
    return best;
  };
  const cuts = [0, ...picks.sort((a, b) => a - b).map((i) => snap(i / 2)), duration];
  const sections = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    let s = 0;
    const a = Math.floor(cuts[i] * fps);
    const b = Math.min(frames, Math.floor(cuts[i + 1] * fps));
    for (let k = a; k < b; k++) s += energy[k];
    sections.push({ start: cuts[i], end: cuts[i + 1], level: s / Math.max(1, b - a) });
  }
  const levels = sections.map((s) => s.level);
  const min = Math.min(...levels);
  const range = Math.max(0.05, Math.max(...levels) - min);
  sections.forEach((s, i) => {
    const rel = (s.level - min) / range;
    if (sections.length === 1) s.label = 'Full song';
    else if (i === 0 && rel < 0.7) s.label = 'Intro';
    else if (i === sections.length - 1 && rel < 0.7) s.label = 'Outro';
    else if (rel > 0.66) s.label = 'Peak';
    else if (rel > 0.33) s.label = i + 1 < sections.length && sections[i + 1].level > s.level + range * 0.2 ? 'Build' : 'Verse';
    else s.label = 'Break';
  });
  return sections;
}

/** Best clip start: loud window that begins with a lift, aligned to a downbeat. */
export function findBestWindow(energy, fps, duration, seconds, starts = []) {
  if (duration <= seconds) return { start: 0, end: duration };
  const sum = new Float64Array(energy.length + 1);
  for (let i = 0; i < energy.length; i++) sum[i + 1] = sum[i] + energy[i];
  const mean = (a, b) => {
    const i = clamp(Math.floor(a * fps), 0, energy.length);
    const j = clamp(Math.floor(b * fps), 0, energy.length);
    return j > i ? (sum[j] - sum[i]) / (j - i) : 0;
  };
  let candidates = starts.filter((t) => t + seconds <= duration);
  if (candidates.length < 4) {
    candidates = [];
    for (let t = 0; t + seconds <= duration; t += 0.5) candidates.push(t);
  }
  let best = 0;
  let bestScore = -Infinity;
  for (const t of candidates) {
    const lift = t > 3 ? mean(t, t + 4) - mean(t - 4, t) : 0;
    const score = mean(t, t + seconds) + 0.7 * Math.max(0, lift);
    if (score > bestScore + 1e-6) {
      bestScore = score;
      best = t;
    }
  }
  return { start: best, end: Math.min(duration, best + seconds) };
}

/**
 * Full-track analysis.
 * @param {Float32Array} mono
 * @param {number} sampleRate
 * @param {(progress: number) => void} [onProgress]
 */
export function analyzeTrack(mono, sampleRate, onProgress = () => {}) {
  const duration = mono.length / sampleRate;
  const fps = duration > 900 ? 30 : 60;
  const frames = Math.max(2, Math.floor(duration * fps));
  const N = 2048;
  const half = N / 2;
  const fft = new FFT(N);
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
  const edges = bandEdges(sampleRate, N);
  const hzPerBin = sampleRate / N;

  const db = new Float32Array(frames * BANDS);
  const rms = new Float32Array(frames);
  const pitch = new Float32Array(frames);
  const chroma = new Float64Array(12);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const magA = new Float32Array(half + 1);
  const magB = new Float32Array(half + 1);
  const tmp = new Float32Array(BANDS);
  const binClass = new Int8Array(half).fill(-1);
  for (let i = 1; i < half; i++) {
    const hz = i * hzPerBin;
    if (hz > 65 && hz < 2100) binClass[i] = ((Math.round(12 * Math.log2(hz / 440)) % 12) + 21) % 12;
  }
  const loPitch = Math.ceil(130 / hzPerBin);
  const hiPitch = Math.floor(1400 / hzPerBin);

  const finish = (f, mag) => {
    spectrumToBands(mag, edges, tmp);
    db.set(tmp, f * BANDS);
    let peak = 1e-9;
    let bin = loPitch;
    for (let i = loPitch; i < hiPitch; i++) {
      if (mag[i] > peak) {
        peak = mag[i];
        bin = i;
      }
    }
    pitch[f] = clamp(Math.log2((bin * hzPerBin) / 130) / 3.4, 0, 1);
    for (let i = 1; i < half; i++) if (binClass[i] >= 0) chroma[binClass[i]] += Math.sqrt(mag[i]);
  };

  // Two real frames per complex transform.
  for (let f = 0; f < frames; f += 2) {
    const c0 = Math.floor((f / fps) * sampleRate) - half;
    const c1 = Math.floor(((f + 1) / fps) * sampleRate) - half;
    let e0 = 0;
    let e1 = 0;
    for (let i = 0; i < N; i++) {
      const a = mono[c0 + i] || 0;
      const b = mono[c1 + i] || 0;
      re[i] = a * win[i];
      im[i] = b * win[i];
      e0 += re[i] * re[i];
      e1 += im[i] * im[i];
    }
    fft.transform(re, im);
    for (let i = 0; i <= half; i++) {
      const j = (N - i) % N;
      const ar = (re[i] + re[j]) / 2;
      const ai = (im[i] - im[j]) / 2;
      const br = (im[i] + im[j]) / 2;
      const bi = (re[j] - re[i]) / 2;
      magA[i] = Math.sqrt(ar * ar + ai * ai) / (N / 4);
      magB[i] = Math.sqrt(br * br + bi * bi) / (N / 4);
    }
    finish(f, magA);
    rms[f] = Math.sqrt(e0 / N);
    if (f + 1 < frames) {
      finish(f + 1, magB);
      rms[f + 1] = Math.sqrt(e1 / N);
    }
    if (f % 600 === 0) onProgress((f / frames) * 0.8);
  }

  // Normalise to this track's own range so quiet masters still fill the frame.
  const top = percentile(db, 0.995);
  const silent = top < -70;
  const norm = (v) => (silent ? 0 : clamp((v - (top - 52)) / 52, 0, 1));
  const range = (a, b) => {
    const i0 = bandForHz(a);
    const i1 = Math.max(i0 + 1, bandForHz(b));
    const out = new Float32Array(frames);
    for (let f = 0; f < frames; f++) {
      let s = 0;
      for (let b2 = i0; b2 < i1; b2++) s += norm(db[f * BANDS + b2]);
      out[f] = s / (i1 - i0);
    }
    return out;
  };
  const stretch = (arr, loP = 0.05, hiP = 0.97, gamma = 1.35) => {
    if (silent) return arr.fill(0);
    const hi = percentile(arr, hiP);
    const lo = Math.min(percentile(arr, loP), hi * 0.75);
    const d = Math.max(0.08, hi - lo);
    for (let i = 0; i < arr.length; i++) arr[i] = Math.min(1.15, Math.pow(Math.max(0, (arr[i] - lo) / d), gamma));
    return arr;
  };

  const flux = new Float32Array(frames);
  const lowFlux = new Float32Array(frames);
  for (let f = 1; f < frames; f++) {
    let s = 0;
    let l = 0;
    for (let b = 0; b < BANDS; b++) {
      const d = norm(db[f * BANDS + b]) - norm(db[(f - 1) * BANDS + b]);
      if (d > 0) {
        s += d;
        if (b < 26) l += d;
      }
    }
    flux[f] = s / BANDS;
    lowFlux[f] = l / 26;
  }
  const onset = new Float32Array(frames);
  const w = Math.round(fps * 0.5);
  let acc = 0;
  for (let f = 0; f < frames + w; f++) {
    if (f < frames) acc += flux[f] + lowFlux[f];
    if (f - 2 * w - 1 >= 0) acc -= flux[f - 2 * w - 1] + lowFlux[f - 2 * w - 1];
    const c = f - w;
    if (c >= 0) onset[c] = Math.max(0, flux[c] + lowFlux[c] - acc / (2 * w + 1));
  }
  let sd = 0;
  for (const v of onset) sd += v * v;
  sd = Math.sqrt(sd / frames) || 1;
  for (let f = 0; f < frames; f++) onset[f] /= sd;
  onProgress(0.86);

  const tempo = detectTempo(onset, fps);
  const soft = new Float32Array(frames);
  for (let f = 0; f < frames; f++) soft[f] = 0.5 * onset[f] + 0.25 * ((onset[f - 1] || 0) + (onset[f + 1] || 0));
  const beatFrames = trackBeats(soft, fps, tempo.bpm);

  // The beat grid averages out lag quantisation, so it gives a finer tempo.
  if (beatFrames.length > 12) {
    const fine = (60 * fps * (beatFrames.length - 1)) / (beatFrames[beatFrames.length - 1] - beatFrames[0]);
    if (Math.abs(fine - tempo.bpm) < 4) tempo.bpm = fine;
  }

  const feats = {
    subBass: smoothEnvelope(stretch(range(25, 90)), fps, 0.012, 0.13),
    bass: smoothEnvelope(stretch(range(60, 250)), fps, 0.018, 0.16),
    mid: smoothEnvelope(stretch(range(300, 2500)), fps, 0.03, 0.2),
    high: smoothEnvelope(stretch(range(4000, 16000)), fps, 0.012, 0.12),
    energy: null,
    transient: smoothEnvelope(stretch(flux, 0.4, 0.985, 1.1), fps, 0.004, 0.09),
    pitch: smoothEnvelope(pitch, fps, 0.07, 0.07),
    centroid: new Float32Array(frames),
    spread: new Float32Array(frames),
  };
  const loud = new Float32Array(frames);
  const rmsTop = 20 * Math.log10(percentile(rms, 0.98) + 1e-7);
  for (let f = 0; f < frames; f++) {
    loud[f] = silent ? 0 : Math.pow(clamp((20 * Math.log10(rms[f] + 1e-7) - (rmsTop - 30)) / 30, 0, 1.1), 1.6);
  }
  feats.energy = smoothEnvelope(loud, fps, 0.03, 0.22);

  const bands = new Uint8Array(frames * BANDS);
  const hold = new Float32Array(BANDS);
  const aB = 1 - Math.exp(-1 / (fps * 0.012));
  const rB = 1 - Math.exp(-1 / (fps * 0.11));
  for (let f = 0; f < frames; f++) {
    let sum = 1e-6;
    let wsum = 0;
    for (let b = 0; b < BANDS; b++) {
      const v = Math.pow(norm(db[f * BANDS + b]), 1.7);
      hold[b] += (v - hold[b]) * (v > hold[b] ? aB : rB);
      bands[f * BANDS + b] = Math.round(hold[b] * 255);
      sum += v;
      wsum += v * b;
    }
    const c = wsum / sum;
    let varr = 0;
    for (let b = 0; b < BANDS; b++) varr += Math.pow(norm(db[f * BANDS + b]), 1.7) * (b - c) * (b - c);
    feats.centroid[f] = c / BANDS;
    feats.spread[f] = Math.sqrt(varr / sum) / BANDS;
  }
  smoothEnvelope(stretch(feats.centroid, 0.05, 0.95, 1), fps, 0.12, 0.12);
  smoothEnvelope(stretch(feats.spread, 0.05, 0.95, 1), fps, 0.15, 0.15);
  onProgress(0.94);

  // Beat pulse: decays from each tracked beat, scaled by how hard it hits.
  const beat = new Float32Array(frames);
  const beatIndex = new Uint32Array(frames);
  const phase = new Float32Array(frames);
  const strength = beatFrames.map((b) => {
    let m = 0;
    for (let k = b - 2; k <= b + 2; k++) m = Math.max(m, onset[k] || 0);
    return m;
  });
  const ref = percentile(strength, 0.8) || 1;
  const barSum = [0, 0, 0, 0];
  beatFrames.forEach((b, i) => {
    barSum[i % 4] += (lowFlux[b] || 0) + (lowFlux[b + 1] || 0) + 0.3 * (feats.subBass[Math.min(frames - 1, b + 2)] || 0);
  });
  const barOffset = barSum.indexOf(Math.max(...barSum));
  for (let i = 0; i < beatFrames.length; i++) {
    const a = beatFrames[i];
    const b = i + 1 < beatFrames.length ? beatFrames[i + 1] : frames;
    const s = clamp(strength[i] / ref, 0, 1.1);
    const lvl = clamp(0.25 + feats.energy[Math.min(frames - 1, a + 2)] * 1.2, 0, 1);
    for (let f = a; f < b; f++) {
      beat[f] = (0.35 + 0.65 * s) * lvl * Math.exp(-(f - a) / (fps * 0.16));
      beatIndex[f] = i + 4 - barOffset;
      phase[f] = (f - a) / Math.max(1, b - a);
    }
  }
  const beats = Float32Array.from(beatFrames, (b) => b / fps);
  const downbeats = Array.from(beats).filter((_, i) => i % 4 === barOffset);
  const sections = detectSections(frames, fps, bands, feats.energy, downbeats, duration);

  const PEAKS = Math.min(3000, Math.max(200, Math.floor(duration * 20)));
  const peaks = new Float32Array(PEAKS);
  const span = mono.length / PEAKS;
  let maxPeak = 1e-4;
  for (let i = 0; i < PEAKS; i++) {
    const a = Math.floor(i * span);
    const b = Math.floor((i + 1) * span);
    let m = 0;
    let s = 0;
    for (let k = a; k < b; k += 2) {
      const v = Math.abs(mono[k]);
      if (v > m) m = v;
      s += v * v;
    }
    peaks[i] = 0.4 * m + 0.6 * Math.sqrt((2 * s) / Math.max(1, b - a)) * 1.6;
    if (peaks[i] > maxPeak) maxPeak = peaks[i];
  }
  for (let i = 0; i < PEAKS; i++) peaks[i] /= maxPeak;

  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const strengths = {};
  for (const k of FEATURE_KEYS) strengths[k] = clamp(mean(feats[k]), 0, 1);
  strengths.beat = clamp(tempo.confidence, 0, 1);
  const crest = mean(feats.energy);
  const key = detectKey(chroma);
  let bright = 0;
  for (let i = 0; i < db.length; i += BANDS * 7) {
    let lowSum = 0;
    let highSum = 0;
    for (let b = 0; b < 48; b++) lowSum += norm(db[i + b]);
    for (let b = 48; b < BANDS; b++) highSum += norm(db[i + b]);
    bright += highSum / (lowSum + highSum + 1e-6);
  }
  bright = clamp((bright / Math.ceil(db.length / (BANDS * 7))) * 2.2, 0, 1);
  const arousal = clamp(0.35 * ((tempo.bpm - 70) / 90) + 0.35 * crest * 1.4 + 0.3 * tempo.confidence, 0, 1);
  const profile = {
    duration,
    bpm: Math.round(tempo.bpm),
    tempoConfidence: tempo.confidence,
    key: key.name,
    mode: key.mode,
    strengths,
    arousal,
    brightness: bright,
    character: describe(arousal, bright, key.mode, strengths),
    drops: {
      15: findBestWindow(feats.energy, fps, duration, 15, downbeats),
      30: findBestWindow(feats.energy, fps, duration, 30, downbeats),
      60: findBestWindow(feats.energy, fps, duration, 60, downbeats),
    },
  };
  onProgress(1);
  return { fps, frames, duration, bands, ...feats, beat, beatIndex, phase, beats, peaks, sections, profile };
}

function describe(arousal, bright, mode, s) {
  if (arousal > 0.66) return s.subBass > 0.42 ? 'Driving, bass-heavy' : 'High-energy';
  if (arousal > 0.42) return mode === 'minor' ? 'Moody, mid-tempo' : 'Warm, upbeat';
  return bright > 0.5 ? 'Airy, atmospheric' : 'Calm, intimate';
}

/** ArrayBuffers in an analysis result, for zero-copy postMessage. */
export function transferables(result) {
  return Object.values(result).filter((v) => ArrayBuffer.isView(v)).map((v) => v.buffer);
}
