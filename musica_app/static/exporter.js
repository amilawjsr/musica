/**
 * MUSICA | Exporter
 * Renders offline from the same project and analysis the preview uses, so the file
 * matches what was on screen frame for frame. Work stays on the device.
 *
 *   mp4         H.264 + AAC (Opus when the browser has no AAC encoder)
 *   webm        VP9/VP8 + Opus
 *   gif         palette GIF, 14 fps, 360 px short side
 *   png         still at the playhead
 *   mov, hevc   desktop app only, finished by the local FFmpeg
 */

import { Renderer, preloadImages } from './renderer.js';
import { createSample, idleSample } from './audio.js';
import { WebMMuxer } from './webm-muxer.js';
import { MP4Muxer } from './mp4-muxer.js';
import { GifEncoder, buildPalette } from './gif-encoder.js';
import { clone, formatById, setFormat } from './project.js';
import { loadFonts } from './layers.js';

export const RESOLUTIONS = [
  { id: 720, name: '720p', hint: 'Fast' }, { id: 1080, name: '1080p', hint: 'Social' }, { id: 1440, name: '1440p', hint: 'Sharp' }, { id: 2160, name: '4K', hint: 'Master' },
];
export const QUALITIES = { compact: { name: 'Compact', bpp: 0.06 }, high: { name: 'High', bpp: 0.115 }, max: { name: 'Maximum', bpp: 0.22 } };

const even = (v) => Math.round(v / 2) * 2;

export function frameSize(formatId, short) {
  const f = formatById(formatId);
  const k = short / Math.min(f.w, f.h);
  return { width: even(f.w * k), height: even(f.h * k) };
}

export function videoBitrate(width, height, fps, quality) {
  // Bits per frame fall as frames get closer together.
  const rate = width * height * 30 * Math.pow(fps / 30, 0.7) * (QUALITIES[quality] || QUALITIES.high).bpp;
  return Math.round(Math.max(1.5e6, Math.min(90e6, rate)));
}

/** Estimated size in bytes. */
export function estimateSize({ format, short, fps, quality, seconds, target }) {
  const { width, height } = frameSize(target, short);
  if (format === 'png') return width * height * 1.6;
  if (format === 'gif') return 360 * 360 * (Math.max(width, height) / Math.min(width, height)) * 14.3 * Math.min(15, seconds) * 0.35;
  return ((videoBitrate(width, height, fps, quality) + 192e3) / 8) * seconds;
}

/** Yield without timers: background tabs throttle setTimeout but not message ports. */
let channel = null;
const waiting = [];
const breathe = () => new Promise((r) => {
  if (!channel) {
    channel = new MessageChannel();
    channel.port1.onmessage = () => waiting.shift()?.();
  }
  waiting.push(r);
  channel.port2.postMessage(0);
});

const aborted = () => new DOMException('Export cancelled', 'AbortError');

async function pickVideoConfig(kind, width, height, fps, bitrate) {
  if (typeof VideoEncoder === 'undefined') return null;
  const list = kind === 'mp4'
    ? ['avc1.640033', 'avc1.640032', 'avc1.64002A', 'avc1.640028', 'avc1.4D0033', 'avc1.4D0028', 'avc1.42003E', 'avc1.42002A', 'avc1.420028']
    : ['vp09.00.51.08', 'vp09.00.41.08', 'vp8'];
  for (const codec of list) {
    const cfg = { codec, width, height, bitrate, framerate: fps, latencyMode: 'quality', bitrateMode: 'variable', ...(kind === 'mp4' ? { avc: { format: 'avc' } } : {}) };
    try {
      if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg;
    } catch (_) { /* try the next profile */ }
  }
  return null;
}

async function pickAudioConfig(kind) {
  if (typeof AudioEncoder === 'undefined') return null;
  const base = { sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };
  for (const [codec, id] of kind === 'mp4' ? [['mp4a.40.2', 'aac'], ['opus', 'opus']] : [['opus', 'opus']]) {
    try {
      if ((await AudioEncoder.isConfigSupported({ ...base, codec })).supported) return { ...base, codec, id };
    } catch (_) { /* next */ }
  }
  return null;
}

/** What this browser (plus the optional desktop helper) can produce. */
export async function capabilities(server = null) {
  const mp4 = await pickVideoConfig('mp4', 1080, 1920, 30, 8e6);
  const webm = await pickVideoConfig('webm', 1080, 1920, 30, 8e6);
  const aac = await pickAudioConfig('mp4');
  const opus = await pickAudioConfig('webm');
  const ff = Boolean(server?.ffmpeg);
  const recorder = typeof MediaRecorder !== 'undefined' && Boolean(HTMLCanvasElement.prototype.captureStream);
  const nativeMp4 = Boolean(mp4 && aac);
  const nativeWebm = Boolean(webm && opus);
  const any = nativeMp4 || nativeWebm || recorder;
  return {
    ffmpeg: ff,
    realtime: !nativeMp4 && !nativeWebm,
    aac: aac?.id === 'aac',
    formats: [
      { id: 'mp4', name: 'MP4', hint: 'Best for every platform', ok: nativeMp4 || (any && ff) || (recorder && MediaRecorder.isTypeSupported('video/mp4')) },
      { id: 'webm', name: 'WebM', hint: 'Small, for the web', ok: nativeWebm || (recorder && MediaRecorder.isTypeSupported('video/webm')) },
      { id: 'gif', name: 'GIF', hint: 'Silent loop, up to 15 s', ok: true },
      { id: 'png', name: 'PNG', hint: 'Still at the playhead', ok: true },
      { id: 'mov', name: 'MOV', hint: 'For editing apps', ok: any && ff, desktop: true },
      { id: 'hevc', name: 'HEVC', hint: 'Half the size of MP4', ok: any && ff, desktop: true },
    ],
  };
}

/** Clip audio with fades, at 48 kHz stereo. */
async function renderAudio(buffer, start, end, fadeIn, fadeOut) {
  const rate = 48000;
  const len = Math.max(1, Math.ceil((end - start) * rate));
  const ctx = new OfflineAudioContext(2, len, rate);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const g = ctx.createGain();
  const dur = end - start;
  g.gain.setValueAtTime(fadeIn > 0 ? 0 : 1, 0);
  if (fadeIn > 0) g.gain.linearRampToValueAtTime(1, Math.min(dur, fadeIn));
  if (fadeOut > 0) {
    g.gain.setValueAtTime(1, Math.max(fadeIn, dur - fadeOut));
    g.gain.linearRampToValueAtTime(0, dur);
  }
  src.connect(g).connect(ctx.destination);
  src.start(0, start, dur);
  return ctx.startRendering();
}

async function encodeAudio(pcm, cfg, muxer, signal, fail) {
  const enc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: fail });
  const { id, ...config } = cfg;
  enc.configure(config);
  const L = pcm.getChannelData(0);
  const R = pcm.getChannelData(1);
  const step = 4800;
  for (let i = 0; i < L.length; i += step) {
    if (signal?.aborted) throw aborted();
    const n = Math.min(step, L.length - i);
    const data = new Float32Array(n * 2);
    data.set(L.subarray(i, i + n), 0);
    data.set(R.subarray(i, i + n), n);
    const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / 48000) * 1e6), data });
    enc.encode(ad);
    ad.close();
    if (enc.encodeQueueSize > 40) await breathe();
  }
  await enc.flush();
  enc.close();
}

/** Audio-reactive input for a frame time, for a song or an idle loop. */
function sampler(engine, gain) {
  const out = createSample();
  return engine?.track?.analysis ? (t) => engine.sampleAt(t, gain, out) : (t) => idleSample(t + 4, 0.85, out);
}

/**
 * Export one frame shape.
 * @param {object} o
 * @param {object} o.project
 * @param {import('./audio.js').AudioEngine} o.engine
 * @param {{format:string,short:number,fps:number,quality:string,start:number,end:number,fadeIn:number,fadeOut:number,target:string,time?:number}} o.settings
 * @param {(p:{ratio:number,stage:string,fps:number,eta:number})=>void} o.onProgress
 * @param {(canvas:HTMLCanvasElement)=>void} o.onFrame
 */
export async function exportOne({ project: source, engine, settings, server = null, signal, onProgress = () => {}, onFrame = () => {} }) {
  const { format, fps: wantFps, start, end } = settings;
  const project = clone({ ...source, assets: {} });
  project.assets = source.assets;
  setFormat(project, settings.target);
  await Promise.all([loadFonts(), preloadImages(project)]);
  const meta = { title: engine?.track?.title, artist: engine?.track?.artist, peaks: engine?.track?.analysis?.peaks };
  const { width, height } = frameSize(settings.target, settings.short);
  const at = sampler(engine, project.gain);
  const renderer = new Renderer({ blocking: true });
  const fail = { error: null };
  const check = () => {
    if (signal?.aborted) throw aborted();
    if (fail.error) throw fail.error;
  };

  /** Let trails and smoothed reactions settle before the first exported frame. */
  const warmUp = (t0, dt) => {
    for (let i = 14; i > 0; i--) renderer.render(project, at(Math.max(0, t0 - i * dt)), dt, { meta });
  };

  try {
    if (format === 'png') {
      renderer.setSize(width, height);
      const t = settings.time ?? start;
      warmUp(t, 1 / 30);
      renderer.render(project, at(t), 1 / 30, { meta });
      onFrame(renderer.canvas);
      const blob = await new Promise((r) => renderer.canvas.toBlob(r, 'image/png'));
      if (!blob) throw new Error('This device could not create an image at that size.');
      return { blob, ext: 'png', width, height, seconds: 0, codec: 'PNG', notes: [] };
    }

    if (format === 'gif') return await exportGif({ project, renderer, at, meta, settings, check, warmUp, onProgress, onFrame });

    const hasAudio = Boolean(engine?.track?.buffer);
    const kind = format === 'webm' ? 'webm' : 'mp4';
    const fps = wantFps;
    const bitrate = videoBitrate(width, height, fps, settings.quality);
    let useKind = kind;
    let vcfg = await pickVideoConfig(kind, width, height, fps, bitrate);
    let acfg = hasAudio ? await pickAudioConfig(kind) : null;
    if ((!vcfg || (hasAudio && !acfg)) && kind === 'mp4' && server?.ffmpeg) {
      // No H.264 encoder here; make WebM and let the local FFmpeg finish it.
      useKind = 'webm';
      vcfg = await pickVideoConfig('webm', width, height, fps, bitrate);
      acfg = hasAudio ? await pickAudioConfig('webm') : null;
    }
    if (!vcfg || (hasAudio && !acfg)) {
      if (typeof MediaRecorder === 'undefined') throw new Error(`This browser cannot encode ${width} x ${height} video. Try 1080p, or a current version of Chrome, Edge or Safari.`);
      return await recordRealtime({ project, renderer, engine, at, meta, settings, width, height, fps, bitrate, kind, hasAudio, check, signal, onProgress, onFrame });
    }

    renderer.setSize(width, height);
    const muxer = useKind === 'mp4'
      ? new MP4Muxer({ width, height, fps, audio: acfg ? { codec: acfg.id, sampleRate: 48000, channels: 2 } : null })
      : new WebMMuxer({ width, height, videoCodec: vcfg.codec === 'vp8' ? 'V_VP8' : 'V_VP9', audio: hasAudio });

    onProgress({ ratio: 0, stage: 'Preparing audio', fps: 0, eta: 0 });
    const onError = (e) => { fail.error = e; };
    if (acfg) await encodeAudio(await renderAudio(engine.track.buffer, start, end, settings.fadeIn, settings.fadeOut), acfg, muxer, signal, onError);
    check();

    const encoder = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: onError });
    encoder.configure(vcfg);
    const total = Math.max(1, Math.round((end - start) * fps));
    const began = performance.now();
    let last = 0;
    warmUp(start, 1 / fps);
    try {
      for (let i = 0; i < total; i++) {
        check();
        renderer.render(project, at(start + i / fps), 1 / fps, { meta });
        const frame = new VideoFrame(renderer.canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
        encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
        frame.close();
        while (encoder.encodeQueueSize > 4) {
          await breathe();
          check();
        }
        const now = performance.now();
        if (now - last > 120) {
          last = now;
          const done = i + 1;
          const speed = done / ((now - began) / 1000);
          onProgress({ ratio: (done / total) * 0.97, stage: 'Rendering', fps: speed, eta: (total - done) / speed });
          onFrame(renderer.canvas);
        }
        if (i % 2 === 0) await breathe();
      }
      onProgress({ ratio: 0.98, stage: 'Finishing', fps: 0, eta: 0 });
      await encoder.flush();
      check();
    } finally {
      if (encoder.state !== 'closed') encoder.close();
    }
    let blob = muxer.finalize();
    let ext = useKind;
    let codec = useKind === 'mp4' ? 'H.264' : vcfg.codec === 'vp8' ? 'VP8' : 'VP9';
    let audio = acfg ? acfg.id.toUpperCase() : 'silent';
    const notes = [];
    const convert = format === 'mov' || format === 'hevc' || (format === 'mp4' && (useKind === 'webm' || audio === 'OPUS') && server?.ffmpeg);
    if (convert) {
      onProgress({ ratio: 0.985, stage: 'Converting', fps: 0, eta: 0 });
      const res = await fetch(`/api/convert-mp4?format=${format}`, { method: 'POST', body: blob, signal });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || 'The local converter failed.');
      blob = await res.blob();
      ext = format === 'mov' ? 'mov' : 'mp4';
      codec = format === 'hevc' ? 'HEVC' : 'H.264';
      if (acfg) audio = 'AAC';
    } else if (format === 'mp4' && audio === 'OPUS') {
      notes.push('This browser has no AAC encoder, so the sound is Opus. YouTube and most players accept it; if an app shows no audio, export from Chrome or Edge on Windows or Mac, or from the desktop app with FFmpeg.');
    }
    onProgress({ ratio: 1, stage: 'Done', fps: 0, eta: 0 });
    return { blob, ext, width, height, seconds: end - start, codec: `${codec} · ${audio}`, notes };
  } finally {
    renderer.dispose();
  }
}

async function exportGif({ project, renderer, at, meta, settings, check, warmUp, onProgress, onFrame }) {
  const fps = 100 / 7; // GIF delays are whole hundredths of a second
  const { width, height } = frameSize(settings.target, 360);
  project.post.grain = 0; // noise defeats GIF compression
  renderer.setSize(width, height);
  const { start } = settings;
  const seconds = Math.min(15, settings.end - start);
  const total = Math.max(1, Math.round(seconds * fps));
  const shot = (t, dt) => {
    renderer.render(project, at(t), dt, { meta });
    return renderer.ctx.getImageData(0, 0, width, height).data;
  };
  const samples = [];
  for (let i = 0; i < 10; i++) {
    samples.push(shot(start + (seconds * i) / 10, 1 / fps));
    await breathe();
    check();
  }
  const gif = new GifEncoder(width, height, fps, buildPalette(samples));
  renderer.reset();
  warmUp(start, 1 / fps);
  const began = performance.now();
  for (let i = 0; i < total; i++) {
    check();
    gif.addFrame(shot(start + i / fps, 1 / fps));
    const speed = (i + 1) / ((performance.now() - began) / 1000);
    onProgress({ ratio: (i + 1) / total, stage: 'Rendering', fps: speed, eta: (total - i - 1) / speed });
    onFrame(renderer.canvas);
    await breathe();
  }
  return { blob: gif.finalize(), ext: 'gif', width, height, seconds, codec: 'GIF · 14 fps', notes: settings.end - start > 15 ? ['GIFs are limited to 15 seconds.'] : [] };
}

/** Real-time capture for browsers without WebCodecs. */
async function recordRealtime({ project, renderer, engine, at, meta, settings, width, height, fps, bitrate, kind, hasAudio, check, signal, onProgress, onFrame }) {
  const types = kind === 'mp4' ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'] : ['video/webm;codecs=vp9,opus', 'video/webm'];
  const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t));
  if (!mimeType) throw new Error('This browser cannot record video. Try a current version of Chrome, Edge or Safari.');
  renderer.setSize(width, height);
  const { start, end } = settings;
  const stream = renderer.canvas.captureStream(fps);
  if (hasAudio) for (const track of engine.captureStream().getAudioTracks()) stream.addTrack(track);
  const chunks = [];
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate, audioBitsPerSecond: 192000 });
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise((resolve, reject) => {
    rec.onstop = resolve;
    rec.onerror = (e) => reject(e.error || new Error('Recording failed'));
  });
  const t0 = performance.now();
  if (hasAudio) {
    engine.seek(start);
    await engine.play();
  }
  rec.start(1000);
  let prev = start;
  try {
    for (;;) {
      check();
      const t = hasAudio ? engine.currentTime : start + (performance.now() - t0) / 1000;
      if (t >= end || (hasAudio && !engine.isPlaying && performance.now() - t0 > 1500)) break;
      renderer.render(project, at(t), Math.max(0.001, t - prev), { meta });
      prev = t;
      onProgress({ ratio: Math.max(0, (t - start) / (end - start)), stage: 'Recording in real time', fps, eta: end - t });
      onFrame(renderer.canvas);
      await new Promise((r) => requestAnimationFrame(r));
    }
  } finally {
    engine?.pause?.();
    if (rec.state !== 'inactive') rec.stop();
    signal?.aborted || await stopped.catch(() => {});
  }
  check();
  const mp4 = mimeType.startsWith('video/mp4');
  return {
    blob: new Blob(chunks, { type: mp4 ? 'video/mp4' : 'video/webm' }), ext: mp4 ? 'mp4' : 'webm', width, height, seconds: end - start, codec: 'Recorded live',
    notes: kind === 'mp4' && !mp4 ? ['This browser can only record WebM. Use Chrome, Edge or Safari for MP4.'] : [],
  };
}

export async function saveToFolder(blob, filename, dir) {
  const qs = new URLSearchParams({ filename, dir, format: 'raw' });
  const res = await fetch(`/api/save-video?${qs}`, { method: 'POST', body: blob });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not save to that folder.');
  return data;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export const safeName = (s) => String(s || 'musica').normalize('NFKD').replace(/[^\w\s.-]/g, '').trim().replace(/[\s-]+/g, '-').slice(0, 60) || 'musica';
