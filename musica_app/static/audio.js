/**
 * MUSICA | Audio engine
 *
 * Playback, decoding, microphone input and the per-frame `sample` every visual reads.
 * Loaded tracks are sampled from the precomputed analysis timeline. The Web Audio
 * analyser is only used for the microphone and for the moment before analysis lands.
 */

import { BANDS, FFT, analyzeTrack, bandEdges, bandForHz, spectrumToBands } from './analysis.js';

export const HISTORY = 128;
const WAVE = 256;
const FEATURES = ['subBass', 'bass', 'mid', 'high', 'energy', 'transient', 'pitch', 'centroid', 'spread', 'beat'];
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Linear-bin index -> log band, for the classic engines which expect an FFT-style array. */
const LINEAR_MAP = Uint8Array.from({ length: 256 }, (_, i) => bandForHz(Math.max(30, i * 21.5)));

export function createSample() {
  return {
    time: 0,
    duration: 0,
    idle: true,
    subBass: 0, bass: 0, mid: 0, high: 0, energy: 0, transient: 0, pitch: 0.4, centroid: 0.4, spread: 0.4, beat: 0,
    beatCount: 0,
    beatPhase: 0,
    bpm: 120,
    gain: 1,
    bands: new Float32Array(BANDS),
    wave: new Float32Array(WAVE),
    hist: new Uint8Array(BANDS * HISTORY),
    freq: new Uint8Array(256),
    waveBytes: new Uint8Array(WAVE).fill(128),
  };
}

function finishSample(s) {
  for (let i = 0; i < 256; i++) s.freq[i] = Math.min(255, s.bands[LINEAR_MAP[i]] * 255);
  for (let i = 0; i < WAVE; i++) s.waveBytes[i] = Math.max(0, Math.min(255, 128 + s.wave[i] * 127));
  return s;
}

/** Read the analysis timeline at time t. Pure: same inputs, same frame. */
export function sampleTimeline(track, t, gain, out) {
  const { analysis: a, mono, sampleRate } = track;
  const pos = Math.max(0, Math.min(a.frames - 1.001, t * a.fps));
  const i = Math.floor(pos);
  const f = pos - i;
  for (const k of FEATURES) out[k] = (a[k][i] * (1 - f) + a[k][i + 1] * f) * (k === 'pitch' || k === 'centroid' || k === 'spread' ? 1 : gain);
  out.beat = Math.min(1.3, a.beat[i] * gain);
  out.beatCount = a.beatIndex[i];
  out.beatPhase = a.phase[i];
  out.bpm = a.profile.bpm;
  out.time = t;
  out.duration = a.duration;
  out.idle = false;
  out.gain = gain;
  const g = gain / 255;
  for (let b = 0; b < BANDS; b++) out.bands[b] = Math.min(1.3, (a.bands[i * BANDS + b] * (1 - f) + a.bands[(i + 1) * BANDS + b] * f) * g);
  const step = a.fps / 30;
  for (let r = 0; r < HISTORY; r++) {
    const src = Math.round(pos - r * step) * BANDS;
    if (src < 0) out.hist.fill(0, r * BANDS, (r + 1) * BANDS);
    else out.hist.set(a.bands.subarray(src, src + BANDS), r * BANDS);
  }
  // Start the scope on a rising zero crossing so the wave holds still.
  let c = Math.floor(t * sampleRate);
  for (let k = 0; k < 900; k++) {
    if (mono[c + k] <= 0 && mono[c + k + 1] > 0) {
      c += k;
      break;
    }
  }
  for (let k = 0; k < WAVE; k++) out.wave[k] = Math.max(-1, Math.min(1, (mono[c + k * 4] || 0) * 1.4 * gain));
  return finishSample(out);
}

/** Gentle synthetic motion for an empty studio, thumbnails and tests. */
export function idleSample(t, level, out) {
  const beatT = (t * 1.75) % 1;
  const env = Math.exp(-beatT * 4.5);
  const l = level;
  out.idle = true;
  out.gain = 1;
  out.time = t;
  out.duration = 0;
  out.beat = env * l;
  out.beatCount = Math.floor(t * 1.75);
  out.beatPhase = beatT;
  out.subBass = l * (0.25 + 0.7 * env);
  out.bass = l * (0.4 + 0.4 * Math.sin(t * 1.3) ** 2);
  out.mid = l * (0.45 + 0.35 * Math.sin(t * 0.9 + 1));
  out.high = l * (0.35 + 0.35 * Math.sin(t * 2.1 + 2));
  out.energy = l * (0.55 + 0.25 * Math.sin(t * 0.7));
  out.transient = l * env * 0.8;
  out.pitch = 0.5 + 0.3 * Math.sin(t * 0.8);
  out.centroid = 0.5 + 0.2 * Math.sin(t * 0.5);
  out.spread = 0.5;
  const at = (b, time) => {
    const x = b / BANDS;
    const e = Math.exp(-((time * 1.75) % 1) * 4);
    const v = 0.72 * Math.exp(-x * 1.5) * (0.6 + 0.4 * Math.sin(b * 0.55 + time * 1.7)) + 0.3 * Math.exp(-Math.pow((x - 0.45 - 0.15 * Math.sin(time * 0.6)) * 6, 2));
    return clamp01(l * v * (0.62 + 0.5 * e * (1 - x)) * (0.8 + 0.2 * Math.sin(b * 1.9 - time * 3)));
  };
  for (let b = 0; b < BANDS; b++) out.bands[b] = at(b, t);
  for (let r = 0; r < HISTORY; r++) for (let b = 0; b < BANDS; b++) out.hist[r * BANDS + b] = at(b, t - r / 30 + 20) * 255;
  for (let i = 0; i < WAVE; i++) {
    const x = i / WAVE;
    out.wave[i] = l * 0.55 * (Math.sin(x * 19 + t * 3) * 0.6 + Math.sin(x * 47 - t * 4) * 0.25 + Math.sin(x * 83 + t * 7) * 0.12);
  }
  return finishSample(out);
}

export class AudioEngine extends EventTarget {
  constructor() {
    super();
    this.el = new Audio();
    this.el.preload = 'auto';
    this.ctx = null;
    this.track = null;
    this.loop = null;
    this.volume = 0.9;
    this.mic = null;
    this.analysisProgress = 0;
    this._sample = createSample();
    this._live = null;
    this._url = null;
    this._job = 0;
    this._worker = null;
    for (const e of ['play', 'pause', 'ended']) this.el.addEventListener(e, () => this._emit('state'));
  }

  _emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  _ensureContext() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.source = this.ctx.createMediaElementSource(this.el);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.speaker = this.ctx.createGain();
      this.speaker.gain.value = this.volume;
      this.source.connect(this.analyser);
      this.source.connect(this.speaker);
      this.speaker.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  get hasTrack() { return Boolean(this.track); }
  get ready() { return Boolean(this.track?.analysis); }
  get isPlaying() { return !this.el.paused && !this.el.ended; }
  get currentTime() { return this.el.currentTime || 0; }
  get duration() { return this.track?.duration || 0; }
  get isLive() { return Boolean(this.mic); }

  /** Load a File/Blob. Resolves when playable; 'analysis' fires when the timeline is ready. */
  async load(file, meta = {}) {
    const job = ++this._job;
    this.stopMic();
    this._ensureContext();
    this.el.pause();
    const url = URL.createObjectURL(file);
    try {
      await new Promise((resolve, reject) => {
        const done = (fn) => () => {
          this.el.removeEventListener('loadedmetadata', ok);
          this.el.removeEventListener('error', bad);
          fn();
        };
        const ok = done(resolve);
        const bad = done(() => reject(new Error('This file can’t be played. Try MP3, WAV, M4A, OGG or FLAC.')));
        this.el.addEventListener('loadedmetadata', ok);
        this.el.addEventListener('error', bad);
        this.el.src = url;
      });
    } catch (err) {
      URL.revokeObjectURL(url);
      if (this._url) this.el.src = this._url;
      throw err;
    }
    if (this._url) URL.revokeObjectURL(this._url);
    this._url = url;
    const name = parseTrackName(file.name || 'Untitled');
    this.track = {
      file,
      title: meta.title ?? name.title,
      artist: meta.artist ?? name.artist,
      duration: Number.isFinite(this.el.duration) ? this.el.duration : 0,
      buffer: null,
      mono: null,
      analysis: null,
    };
    this.loop = null;
    this.analysisProgress = 0;
    this._emit('track', this.track);
    this._analyze(job, file);
    return this.track;
  }

  async _analyze(job, file) {
    try {
      const buffer = await this.ctx.decodeAudioData(await file.arrayBuffer());
      if (job !== this._job) return;
      const mono = new Float32Array(buffer.length);
      const n = buffer.numberOfChannels;
      for (let c = 0; c < n; c++) {
        const ch = buffer.getChannelData(c);
        for (let i = 0; i < ch.length; i++) mono[i] += ch[i] / n;
      }
      const track = this.track;
      track.buffer = buffer;
      track.mono = mono;
      track.sampleRate = buffer.sampleRate;
      track.duration = buffer.duration;
      const analysis = await this._runWorker(job, mono, buffer.sampleRate);
      if (job !== this._job || !analysis) return;
      track.analysis = analysis;
      this._emit('analysis', track);
    } catch (err) {
      if (job === this._job) this._emit('analysiserror', err);
    }
  }

  _runWorker(job, mono, sampleRate) {
    this._worker?.terminate();
    this._worker = null;
    return new Promise((resolve, reject) => {
      const inline = () => {
        try {
          resolve(analyzeTrack(mono, sampleRate));
        } catch (err) {
          reject(err);
        }
      };
      let worker;
      try {
        worker = new Worker(new URL('./analysis-worker.js', import.meta.url), { type: 'module' });
      } catch (_) {
        inline();
        return;
      }
      this._worker = worker;
      worker.onerror = () => {
        worker.terminate();
        if (job === this._job) inline();
      };
      worker.onmessage = ({ data }) => {
        if (data.progress !== undefined) {
          this.analysisProgress = data.progress;
          this._emit('progress', data.progress);
          return;
        }
        worker.terminate();
        if (data.error) reject(new Error(data.error));
        else resolve(data.result);
      };
      const copy = mono.slice();
      worker.postMessage({ id: job, mono: copy, sampleRate }, [copy.buffer]);
    });
  }

  async loadDemo() {
    const sr = 44100;
    const { left, right } = synthesizeDemo(sr);
    const file = new File([encodeWav(left, right, sr)], 'MUSICA - Ethereal Horizon.wav', { type: 'audio/wav' });
    return this.load(file, { title: 'Ethereal Horizon', artist: 'MUSICA' });
  }

  async play() {
    if (!this.track) return;
    this.stopMic();
    this._ensureContext();
    if (this.loop && (this.currentTime < this.loop.start - 0.05 || this.currentTime >= this.loop.end - 0.05)) this.seek(this.loop.start);
    else if (this.el.ended) this.seek(0);
    await this.el.play();
  }

  pause() { this.el.pause(); }

  toggle() {
    if (this.isPlaying) this.pause();
    else return this.play();
    return undefined;
  }

  seek(t) {
    if (!this.track) return;
    this.el.currentTime = Math.max(0, Math.min(this.duration - 0.01, t));
    this._emit('seek');
  }

  setVolume(v) {
    this.volume = v;
    if (this.speaker) this.speaker.gain.value = v;
  }

  setMuted(muted) {
    if (this.speaker) this.speaker.gain.value = muted ? 0 : this.volume;
  }

  /** Audio stream for the real-time recording fallback; independent of monitor volume. */
  captureStream() {
    this._ensureContext();
    if (!this.streamDest) {
      this.streamDest = this.ctx.createMediaStreamDestination();
      this.source.connect(this.streamDest);
    }
    return this.streamDest.stream;
  }

  async startMic() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser doesn’t allow microphone access here.');
    this._ensureContext();
    this.pause();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    const node = this.ctx.createMediaStreamSource(stream);
    node.connect(this.analyser);
    this.mic = { stream, node };
    this._live = null;
    this._emit('state');
  }

  stopMic() {
    if (!this.mic) return;
    this.mic.node.disconnect();
    this.mic.stream.getTracks().forEach((t) => t.stop());
    this.mic = null;
    this._emit('state');
  }

  /** Current frame for the live preview. */
  sample(gain, now, dt) {
    if (this.isPlaying && this.loop && this.currentTime >= this.loop.end) this.seek(this.loop.start);
    if (this.mic) return this._sampleLive(gain, dt);
    if (this.track?.analysis) return sampleTimeline(this.track, this.currentTime, gain, this._sample);
    if (this.isPlaying) return this._sampleLive(gain, dt);
    return idleSample(now, 0.62, this._sample);
  }

  sampleAt(t, gain, out) {
    return sampleTimeline(this.track, t, gain, out);
  }

  /** Analyser path with running normalisation, used for the microphone. */
  _sampleLive(gain, dt) {
    const s = this._sample;
    const an = this.analyser;
    if (!this._live) {
      this._live = {
        fft: new FFT(2048),
        edges: bandEdges(this.ctx.sampleRate, 2048),
        win: Float32Array.from({ length: 2048 }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 2047)),
        buf: new Float32Array(2048),
        re: new Float32Array(2048),
        im: new Float32Array(2048),
        mag: new Float32Array(1025),
        db: new Float32Array(BANDS),
        prev: new Float32Array(BANDS),
        top: -30,
        fluxAvg: 0.02,
        sinceBeat: 1,
        clock: 0,
        intervals: [],
      };
      s.hist.fill(0);
    }
    const L = this._live;
    an.getFloatTimeDomainData(L.buf);
    let e = 0;
    for (let i = 0; i < 2048; i++) {
      L.re[i] = L.buf[i] * L.win[i];
      L.im[i] = 0;
      e += L.buf[i] * L.buf[i];
    }
    L.fft.transform(L.re, L.im);
    for (let i = 0; i <= 1024; i++) L.mag[i] = Math.hypot(L.re[i], L.im[i]) / 512;
    spectrumToBands(L.mag, L.edges, L.db);
    let max = -100;
    for (const v of L.db) if (v > max) max = v;
    L.top = Math.max(-52, max > L.top ? L.top + (max - L.top) * 0.3 : L.top - dt * 1.5);
    let flux = 0;
    const up = 1 - Math.exp(-dt / 0.012);
    const down = 1 - Math.exp(-dt / 0.11);
    for (let b = 0; b < BANDS; b++) {
      const v = Math.pow(clamp01((L.db[b] - (L.top - 50)) / 50), 1.7) * gain;
      flux += Math.max(0, v - L.prev[b]);
      L.prev[b] = v;
      s.bands[b] += (v - s.bands[b]) * (v > s.bands[b] ? up : down);
    }
    flux /= BANDS;
    const avg = (a, z) => {
      let t = 0;
      for (let b = a; b < z; b++) t += s.bands[b];
      return t / (z - a);
    };
    s.subBass = avg(0, bandForHz(90)) * 1.15;
    s.bass = avg(bandForHz(60), bandForHz(250)) * 1.15;
    s.mid = avg(bandForHz(300), bandForHz(2500)) * 1.3;
    s.high = avg(bandForHz(4000), BANDS) * 1.7;
    s.energy = clamp01(((20 * Math.log10(Math.sqrt(e / 2048) + 1e-6) + 48) / 40) * gain);
    L.fluxAvg += (flux - L.fluxAvg) * Math.min(1, dt * 1.5);
    s.transient = Math.max(s.transient * Math.exp(-dt / 0.09), clamp01((flux / (L.fluxAvg + 0.004) - 1.2) * 0.5));
    let w = 0;
    let sum = 1e-6;
    for (let b = 0; b < BANDS; b++) {
      w += s.bands[b] * b;
      sum += s.bands[b];
    }
    s.centroid += (clamp01((w / sum / BANDS) * 1.6 - 0.2) - s.centroid) * Math.min(1, dt * 7);
    let pk = 10;
    for (let b = 22; b < 58; b++) if (s.bands[b] > s.bands[pk]) pk = b;
    s.pitch += (clamp01((pk - 22) / 36) - s.pitch) * Math.min(1, dt * 12);
    L.sinceBeat += dt;
    s.beat *= Math.exp(-dt / 0.16);
    if (flux > L.fluxAvg * 1.9 + 0.012 && s.subBass > 0.2 && L.sinceBeat > 0.27) {
      if (L.sinceBeat < 1.1) L.intervals.push(L.sinceBeat);
      if (L.intervals.length > 12) L.intervals.shift();
      if (L.intervals.length > 4) s.bpm = Math.round(60 / [...L.intervals].sort((a, b) => a - b)[L.intervals.length >> 1]);
      L.sinceBeat = 0;
      s.beat = 1;
      s.beatCount++;
    }
    s.beatPhase = clamp01((L.sinceBeat * s.bpm) / 60);
    L.clock += dt;
    while (L.clock > 1 / 30) {
      L.clock -= 1 / 30;
      s.hist.copyWithin(BANDS, 0, BANDS * (HISTORY - 1));
    }
    for (let b = 0; b < BANDS; b++) s.hist[b] = Math.min(255, s.bands[b] * 255);
    s.gain = 1;
    for (let k = 0; k < WAVE; k++) s.wave[k] = Math.max(-1, Math.min(1, L.buf[k * 4] * 2 * gain));
    s.idle = false;
    s.time = this.mic ? performance.now() / 1000 : this.currentTime;
    s.duration = this.mic ? 0 : this.duration;
    return finishSample(s);
  }
}

/** "Artist - Title (Official Video).mp3" -> { artist, title } */
export function parseTrackName(fileName) {
  const base = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/_/g, ' ')
    .replace(/\s*[[(](official|lyric|audio|video|hd|hq|4k|free|visuali[sz]er)[^\])]*[\])]/gi, '')
    .replace(/^\d{1,3}[.\s-]+(?=\D)/, '')
    .trim();
  const parts = base.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() };
  return { artist: '', title: base || 'Untitled' };
}

/** 48-second demo with an intro, build, drop and outro, so every feature has something to show. */
function synthesizeDemo(sr) {
  const bpm = 120;
  const beatDur = 60 / bpm;
  const dur = 48;
  const n = sr * dur;
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const TAU = Math.PI * 2;
  const chords = [
    [130.81, 155.56, 196.0, 233.08, 293.66],
    [103.83, 130.81, 155.56, 196.0, 233.08],
    [116.54, 146.83, 174.61, 233.08, 293.66],
    [98.0, 146.83, 174.61, 233.08, 293.66],
  ];
  const arp = [523.25, 622.25, 783.99, 932.33, 1174.66, 932.33, 783.99, 622.25];
  let seed = 7;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  let hp = 0;
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const bar = Math.floor(t / (beatDur * 4));
    const part = bar < 4 ? 0 : bar < 8 ? 1 : bar < 20 ? 2 : 3;
    const chord = chords[bar % 4];
    const ph = (t % beatDur) / beatDur;
    const beatNo = Math.floor(t / beatDur);
    const duck = part === 2 ? Math.min(1, 0.25 + ph * 1.6) : 1;
    let pl = 0;
    let pr = 0;
    for (let k = 0; k < 5; k++) {
      const w = TAU * chord[k] * t;
      pl += Math.sin(w) + 0.35 * Math.sin(2.003 * w + k);
      pr += Math.sin(1.0035 * w + k) + 0.35 * Math.sin(1.996 * w);
    }
    const open = part === 1 ? 0.12 + 0.5 * ((t - 8) / 8) : part === 2 ? 0.55 : 0.16;
    lpL += (pl * 0.05 * duck - lpL) * open;
    lpR += (pr * 0.05 * duck - lpR) * open;
    let mono = 0;
    if (part >= 1 && part < 3) {
      const kick = ph < 0.6 ? Math.sin(TAU * (46 * ph * beatDur - 3.4 * Math.exp(-ph * 26))) * Math.exp(-ph * 7) : 0;
      mono += kick * (part === 2 ? 0.62 : 0.34);
    }
    if (part === 2) {
      const bassPh = (t % (beatDur / 2)) / (beatDur / 2);
      mono += Math.tanh(2 * Math.sin(TAU * chord[0] * 0.5 * t)) * 0.2 * duck * Math.exp(-bassPh * 1.4);
      const sph = ph;
      if (beatNo % 2 === 1 && sph < 0.4) mono += (rand() * 0.28 + Math.sin(TAU * 190 * t) * 0.16) * Math.exp(-sph * 15);
    }
    const noise = rand();
    hp = 0.86 * hp + noise * 0.14;
    const hat = ((t + beatDur / 2) % beatDur) / beatDur;
    if (part === 2 || (part === 1 && bar > 5)) mono += (noise - hp) * Math.exp(-hat * 26) * 0.1;
    if (part === 1) mono += (noise - hp) * 0.05 * Math.pow((t - 8) / 8, 3);
    const step = beatDur / 4;
    const si = Math.floor(t / step);
    const sp = (t % step) / step;
    const af = arp[(si + (bar % 4) * 2) % 8];
    const a = (Math.sin(TAU * af * t) + 0.3 * Math.sin(TAU * 2 * af * t)) * Math.exp(-sp * 5) * (part === 0 ? 0.045 : part === 3 ? 0.05 : 0.085);
    const pan = 0.5 + 0.4 * Math.sin(si * 0.9);
    const edge = Math.min(1, t / 0.4, (dur - t) / 2.5);
    left[i] = Math.tanh((lpL + mono + a * (1 - pan) * 1.6) * edge * 1.2);
    right[i] = Math.tanh((lpR + mono + a * pan * 1.6) * edge * 1.2);
  }
  return { left, right };
}

export function encodeWav(left, right, sampleRate) {
  const n = left.length;
  const buf = new ArrayBuffer(44 + n * 4);
  const v = new DataView(buf);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + n * 4, true);
  str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 2, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 4, true);
  v.setUint16(32, 4, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, n * 4, true);
  const pcm = new Int16Array(buf, 44);
  for (let i = 0; i < n; i++) {
    pcm[i * 2] = Math.max(-1, Math.min(1, left[i])) * 32767;
    pcm[i * 2 + 1] = Math.max(-1, Math.min(1, right[i])) * 32767;
  }
  return new Blob([buf], { type: 'audio/wav' });
}
