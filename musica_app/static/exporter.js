/**
 * MUSICA v2 Video Exporter
 * Supports:
 *  1. Instant Turbo Export (offline WebCodecs + pure-JS WebM Muxer — faster than real-time, no waiting!)
 *  2. Native Save-to-Folder via local server (/api/save-video) + optional FFmpeg MP4 transcoding
 *  3. Graceful real-time MediaRecorder fallback for older browsers
 */

import { WebMMuxer } from './webm-muxer.js';

export const VIDEO_FORMATS = [
  { id: 'mp4', name: 'MP4 (H.264)', ext: 'mp4', desc: 'Universal: TikTok, Reels, Shorts, YouTube' },
  { id: 'hevc', name: 'MP4 (HEVC / H.265)', ext: 'mp4', desc: 'Apple 4K / High-Efficiency HDR-ready' },
  { id: 'mov', name: 'MOV (QuickTime)', ext: 'mov', desc: 'Final Cut Pro, Premiere, CapCut, iOS' },
  { id: 'webm', name: 'WebM (VP8/VP9 + Opus)', ext: 'webm', desc: 'Zero-transcode instant web & YouTube' },
  { id: 'gif', name: 'Animated GIF', ext: 'gif', desc: 'Looping social preview & reactions' },
];

export const FORM_FACTORS = [
  {
    id: 'tiktok',
    name: 'TikTok / Shorts / Reels',
    badge: '9:16',
    platforms: 'TikTok, YouTube Shorts, IG Reels',
    hd: { w: 1080, h: 1920 },
    fast: { w: 720, h: 1280 },
  },
  {
    id: 'youtube',
    name: 'YouTube / Widescreen',
    badge: '16:9',
    platforms: 'YouTube, X, Facebook Video',
    hd: { w: 1920, h: 1080 },
    fast: { w: 1280, h: 720 },
  },
  {
    id: 'instagram_square',
    name: 'Instagram / Feed Square',
    badge: '1:1',
    platforms: 'Instagram, Facebook, LinkedIn',
    hd: { w: 1080, h: 1080 },
    fast: { w: 720, h: 720 },
  },
  {
    id: 'facebook_portrait',
    name: 'Facebook / IG Portrait',
    badge: '4:5',
    platforms: 'Facebook Feed, Instagram Portrait',
    hd: { w: 1080, h: 1350 },
    fast: { w: 720, h: 900 },
  },
  {
    id: 'cinema',
    name: 'Cinema Ultrawide',
    badge: '21:9',
    platforms: 'Cinematic, Music Videos',
    hd: { w: 1920, h: 822 },
    fast: { w: 1280, h: 548 },
  },
];

export function supportsInstantWebCodecs() {
  return (
    typeof VideoEncoder !== 'undefined' &&
    typeof AudioEncoder !== 'undefined' &&
    typeof VideoFrame !== 'undefined' &&
    typeof AudioData !== 'undefined'
  );
}

export function pickSupportedMimeType() {
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4;codecs=avc1.4d002a,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) {
      return c;
    }
  }
  return { mime: '', ext: 'webm' };
}

async function resampleClipTo48kStereo(audioBuffer, startTime, duration) {
  const targetRate = 48000;
  const startSample = Math.max(0, Math.floor(startTime * audioBuffer.sampleRate));
  const desiredSamples = Math.max(960, Math.ceil(duration * targetRate));

  // Zero-copy fast path when source audio is already 48 kHz
  if (audioBuffer.sampleRate === targetRate) {
    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;
    const endSample = Math.min(ch0.length, startSample + desiredSamples);
    const len = Math.max(960, endSample - startSample);
    const left = new Float32Array(len);
    const right = new Float32Array(len);
    const copyLen = Math.max(0, endSample - startSample);
    left.set(ch0.subarray(startSample, startSample + copyLen));
    right.set(ch1.subarray(startSample, startSample + copyLen));
    return {
      length: len,
      getChannelData: (c) => (c === 0 ? left : right),
    };
  }

  const offline = new OfflineAudioContext(2, desiredSamples, targetRate);
  const src = offline.createBufferSource();
  src.buffer = audioBuffer;
  src.connect(offline.destination);
  src.start(0, startTime, duration);
  return offline.startRendering();
}

export class VideoExporter {
  constructor(audioEngine, visualEngine) {
    this.audio = audioEngine;
    this.visual = visualEngine;
    this.isExporting = false;
    this.cancelled = false;
    this.recorder = null;
    this._rafId = null;
  }

  cancel() {
    this.cancelled = true;
    if (this.recorder && this.recorder.state !== 'inactive') {
      try {
        this.recorder.stop();
      } catch (_) {}
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this.audio.pause();
    this.audio.setSpeakerMuted(false);
    this.isExporting = false;
  }

  /**
   * Main entry point: uses Instant Offline WebCodecs when supported (faster than real-time!),
   * otherwise falls back to live MediaRecorder.
   */
  async exportVideo(options) {
    if (this.isExporting) throw new Error('An export is already in progress.');
    if (!this.audio.hasTrack) throw new Error('Please upload a song or load the demo track first.');

    if (options.mode !== 'realtime' && supportsInstantWebCodecs()) {
      try {
        return await this._exportInstantOffline(options);
      } catch (err) {
        if (this.cancelled) return null;
        console.warn('Instant WebCodecs export fell back to live recorder:', err);
      }
    }
    return this._exportRealtime(options);
  }

  /**
   * INSTANT OFFLINE RENDERING (Faster than real-time — no waiting for song playback!)
   */
  async _exportInstantOffline({
    width,
    height,
    fps = 30,
    startTime = 0,
    endTime = null,
    sensitivity = 1.0,
    overlayConfig = null,
    editor = null,
    ffmpegAvailable = false,
    videoFormat = 'mp4',
    saveDir = '',
    filenameBase = 'musica-visual',
    onProgress = () => {},
    onFrame = null,
  }) {
    this.isExporting = true;
    this.cancelled = false;
    this.audio.pause();

    const t0 = performance.now();
    onProgress({ phase: 'analyzing', percent: 2, elapsed: 0, total: 1 });

    // 1. Pre-analyze audio offline in milliseconds
    const analysis = await this.audio.analyzeOffline(startTime, endTime, fps, sensitivity);
    if (this.cancelled) {
      this.isExporting = false;
      return null;
    }

    const { frames, audioBuffer, safeStart, clipDuration, totalFrames } = analysis;

    // 2. Pick fastest hardware-accelerated WebCodecs encoder (VP8 realtime is 6x to 12x faster than SW VP9)
    const targetBitrate = width * height >= 1920 * 1080 ? 6_500_000 : 4_200_000;
    const codecCandidates = [
      {
        codec: 'vp8',
        ebml: 'V_VP8',
        config: {
          codec: 'vp8',
          width,
          height,
          bitrate: targetBitrate,
          framerate: fps,
          hardwareAcceleration: 'prefer-hardware',
          latencyMode: 'realtime',
          bitrateMode: 'variable',
        },
      },
      {
        codec: 'vp8',
        ebml: 'V_VP8',
        config: {
          codec: 'vp8',
          width,
          height,
          bitrate: targetBitrate,
          framerate: fps,
        },
      },
      {
        codec: 'vp09.00.10.08',
        ebml: 'V_VP9',
        config: {
          codec: 'vp09.00.10.08',
          width,
          height,
          bitrate: targetBitrate,
          framerate: fps,
          hardwareAcceleration: 'prefer-hardware',
          latencyMode: 'realtime',
        },
      },
    ];

    let chosenVideo = null;
    for (const cand of codecCandidates) {
      const check = await VideoEncoder.isConfigSupported(cand.config).catch(() => ({ supported: false }));
      if (check.supported) {
        chosenVideo = cand;
        break;
      }
    }
    if (!chosenVideo) {
      this.isExporting = false;
      throw new Error('No supported WebCodecs video encoder found.');
    }

    const opusCheck = await AudioEncoder.isConfigSupported({
      codec: 'opus',
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 160_000,
    }).catch(() => ({ supported: false }));
    if (!opusCheck.supported) {
      this.isExporting = false;
      throw new Error('Opus WebCodecs audio encoder not supported.');
    }

    const muxer = new WebMMuxer({
      width,
      height,
      videoCodec: chosenVideo.ebml,
      audioSampleRate: 48000,
      audioChannels: 2,
    });

    let encoderErr = null;
    let dequeueResolver = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk) => muxer.addVideoChunk(chunk),
      error: (e) => (encoderErr = e),
    });
    videoEncoder.ondequeue = () => {
      if (dequeueResolver && videoEncoder.encodeQueueSize <= 14) {
        const res = dequeueResolver;
        dequeueResolver = null;
        res();
      }
    };
    videoEncoder.configure(chosenVideo.config);

    const audioEncoder = new AudioEncoder({
      output: (chunk) => muxer.addAudioChunk(chunk),
      error: (e) => (encoderErr = e),
    });
    audioEncoder.configure({
      codec: 'opus',
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 160_000,
    });

    // 3. Encode full stereo audio clip into Opus in large 200ms blocks
    onProgress({ phase: 'audio', percent: 6, elapsed: 0, total: clipDuration });
    const resampled = await resampleClipTo48kStereo(audioBuffer, safeStart, clipDuration);
    const left = resampled.getChannelData(0);
    const right = resampled.getChannelData(1);
    const totalSamples = resampled.length;
    const chunkSamples = 960 * 10; // 200ms chunks for maximum throughput

    for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
      if (this.cancelled || encoderErr) break;
      const count = Math.min(chunkSamples, totalSamples - offset);
      const planar = new Float32Array(count * 2);
      planar.set(left.subarray(offset, offset + count), 0);
      planar.set(right.subarray(offset, offset + count), count);

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate: 48000,
        numberOfFrames: count,
        numberOfChannels: 2,
        timestamp: Math.round((offset / 48000) * 1_000_000),
        data: planar,
      });
      audioEncoder.encode(audioData);
      audioData.close();
    }

    // 4. Render & encode all video frames at full GPU/CPU speed using OffscreenCanvas + non-blocking queue
    const useOffscreen = typeof OffscreenCanvas !== 'undefined';
    const exportCanvas = useOffscreen ? new OffscreenCanvas(width, height) : document.createElement('canvas');
    if (!useOffscreen) {
      exportCanvas.width = width;
      exportCanvas.height = height;
    }
    const ctx = exportCanvas.getContext('2d', { alpha: false, desynchronized: true });

    const { bg } = this.visual.getPaletteColors({ centroid: 0.5 });
    ctx.fillStyle = `rgb(${bg[0]},${bg[1]},${bg[2]})`;
    ctx.fillRect(0, 0, width, height);

    const frameDurationUs = Math.round(1_000_000 / fps);
    const dt = 1 / fps;
    const keyInterval = Math.max(30, fps * 3);
    const totalDur = audioBuffer.duration;
    let lastUiTick = performance.now();

    for (let f = 0; f < totalFrames; f++) {
      if (this.cancelled || encoderErr) break;

      const sample = frames[f];
      const overlay = overlayConfig
        ? {
            ...overlayConfig,
            currentTime: sample.timeSec,
            duration: totalDur,
          }
        : null;

      this.visual.render(ctx, width, height, sample, dt, overlay);
      if (editor) {
        editor.render(
          ctx,
          width,
          height,
          sample,
          dt,
          {
            title: overlayConfig?.title || this.audio.trackName,
            artist: overlayConfig?.artist || this.audio.artistName,
            currentTime: sample.timeSec,
            duration: totalDur,
          },
          false
        );
      }

      const vf = new VideoFrame(exportCanvas, {
        timestamp: f * frameDurationUs,
        duration: frameDurationUs,
      });
      videoEncoder.encode(vf, { keyFrame: f % keyInterval === 0 });
      vf.close();

      // Non-blocking backpressure: never stall with flush() mid-loop
      if (videoEncoder.encodeQueueSize > 24) {
        await new Promise((resolve) => {
          dequeueResolver = resolve;
          setTimeout(() => {
            if (dequeueResolver === resolve) {
              dequeueResolver = null;
              resolve();
            }
          }, 16);
        });
      }

      // Time-sliced UI update every 120ms (avoids 4ms timer clamp overhead)
      const now = performance.now();
      if (now - lastUiTick >= 120 || f === totalFrames - 1) {
        lastUiTick = now;
        if (onFrame) onFrame(exportCanvas);
        const pct = 8 + (f / totalFrames) * 86;
        const speedMult = ((f / fps) / Math.max(0.05, (now - t0) / 1000)).toFixed(1);
        onProgress({
          phase: 'turbo',
          percent: pct,
          elapsed: f / fps,
          total: clipDuration,
          speedMult,
        });
        await new Promise((r) => requestAnimationFrame(r));
      }
    }

    if (this.cancelled) {
      try { videoEncoder.close(); } catch (_) {}
      try { audioEncoder.close(); } catch (_) {}
      this.isExporting = false;
      return null;
    }

    if (encoderErr) {
      this.isExporting = false;
      throw encoderErr;
    }

    onProgress({ phase: 'muxing', percent: 96, elapsed: clipDuration, total: clipDuration });
    await Promise.all([videoEncoder.flush(), audioEncoder.flush()]);
    videoEncoder.close();
    audioEncoder.close();

    const webmBlob = muxer.finalize();
    return this._deliverFinishedVideo({
      blob: webmBlob,
      ext: 'webm',
      filenameBase,
      saveDir,
      ffmpegAvailable,
      videoFormat,
      clipDuration,
      onProgress,
    });
  }

  /**
   * Real-time MediaRecorder fallback
   */
  async _exportRealtime({
    width,
    height,
    fps = 60,
    startTime = 0,
    endTime = null,
    sensitivity = 1.0,
    overlayConfig = null,
    editor = null,
    muteSpeakers = false,
    ffmpegAvailable = false,
    videoFormat = 'mp4',
    saveDir = '',
    filenameBase = 'musica-visual',
    onProgress = () => {},
    onFrame = null,
  }) {
    this.isExporting = true;
    this.cancelled = false;

    const totalDur = this.audio.duration;
    const safeStart = Math.max(0, Math.min(totalDur - 0.5, startTime));
    const safeEnd = endTime && endTime > safeStart ? Math.min(totalDur, endTime) : totalDur;
    const clipDuration = Math.max(0.5, safeEnd - safeStart);

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext('2d', { alpha: false });

    const { bg } = this.visual.getPaletteColors({ centroid: 0.5 });
    ctx.fillStyle = `rgb(${bg[0]},${bg[1]},${bg[2]})`;
    ctx.fillRect(0, 0, width, height);

    const { mime, ext } = pickSupportedMimeType();
    const videoStream = exportCanvas.captureStream(fps);
    const audioStream = this.audio.getAudioStream();
    const combined = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...audioStream.getAudioTracks(),
    ]);

    const bitsPerSecond = width * height >= 1920 * 1080 ? 10_000_000 : 6_500_000;
    const recorderOpts = { videoBitsPerSecond: bitsPerSecond, audioBitsPerSecond: 192_000 };
    if (mime) recorderOpts.mimeType = mime;

    const chunks = [];
    this.recorder = new MediaRecorder(combined, recorderOpts);
    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const stopPromise = new Promise((resolve) => {
      this.recorder.onstop = () => resolve();
    });

    this.audio.pause();
    this.audio.seek(safeStart);
    this.audio.setSpeakerMuted(muteSpeakers);

    await new Promise((r) => setTimeout(r, 120));
    if (this.cancelled) return null;

    this.recorder.start(250);
    await this.audio.play();

    let lastTs = performance.now();
    const renderLoop = (now) => {
      if (this.cancelled) return;
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      const cur = this.audio.currentTime;
      const sample = this.audio.sample(sensitivity, now / 1000);
      const overlay = overlayConfig ? { ...overlayConfig, currentTime: cur, duration: totalDur } : null;

      this.visual.render(ctx, width, height, sample, dt, overlay);
      if (editor) {
        editor.render(
          ctx,
          width,
          height,
          sample,
          dt,
          {
            title: overlayConfig?.title || this.audio.trackName,
            artist: overlayConfig?.artist || this.audio.artistName,
            currentTime: cur,
            duration: totalDur,
          },
          false
        );
      }
      if (onFrame) onFrame(exportCanvas);

      const elapsed = Math.max(0, cur - safeStart);
      onProgress({
        phase: 'recording',
        percent: Math.min(98, (elapsed / clipDuration) * 98),
        elapsed,
        total: clipDuration,
      });

      if (cur >= safeEnd - 0.04 || this.audio.audioEl.ended) {
        this.audio.pause();
        if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
        return;
      }
      this._rafId = requestAnimationFrame(renderLoop);
    };

    this._rafId = requestAnimationFrame(renderLoop);
    await stopPromise;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }

    this.audio.setSpeakerMuted(false);
    videoStream.getTracks().forEach((t) => t.stop());

    if (this.cancelled) {
      this.isExporting = false;
      return null;
    }

    const blob = new Blob(chunks, { type: mime || 'video/webm' });
    return this._deliverFinishedVideo({
      blob,
      ext,
      filenameBase,
      saveDir,
      ffmpegAvailable,
      videoFormat,
      clipDuration,
      onProgress,
    });
  }

  /**
   * Saves directly to the user's chosen local folder (via /api/save-video),
   * or falls back to browser download (with optional FFmpeg MP4 transcoding).
   */
  async _deliverFinishedVideo({ blob, ext, filenameBase, saveDir, ffmpegAvailable, videoFormat = 'mp4', clipDuration, onProgress }) {
    const safeName =
      filenameBase.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'musica-video';
    let finalBlob = blob;
    let finalExt = ext;

    // Option A: Save directly to chosen local folder on disk via local server
    if (saveDir) {
      onProgress({
        phase: ffmpegAvailable && videoFormat !== 'webm' ? 'converting' : 'saving',
        percent: 98,
        elapsed: clipDuration,
        total: clipDuration,
      });
      try {
        const qs = new URLSearchParams({
          dir: saveDir,
          filename: `${safeName}.${ext}`,
          format: videoFormat,
          mp4: videoFormat === 'mp4' ? '1' : '0',
        });
        const resp = await fetch(`/api/save-video?${qs.toString()}`, {
          method: 'POST',
          headers: { 'Content-Type': blob.type || 'video/webm' },
          body: blob,
        });
        if (resp.ok) {
          const info = await resp.json();
          this.isExporting = false;
          onProgress({
            phase: 'done',
            percent: 100,
            elapsed: clipDuration,
            total: clipDuration,
            fileName: info.filename,
            savedPath: info.savedPath,
          });
          return info;
        }
      } catch (err) {
        console.warn('Direct folder save failed, falling back to browser download:', err);
      }
    }

    // Option B: Convert WebM -> MP4 if FFmpeg available, then browser download
    if (finalExt === 'webm' && ffmpegAvailable) {
      onProgress({ phase: 'converting', percent: 98, elapsed: clipDuration, total: clipDuration });
      try {
        const resp = await fetch('/api/convert-mp4', {
          method: 'POST',
          headers: { 'Content-Type': 'video/webm' },
          body: finalBlob,
        });
        if (resp.ok) {
          finalBlob = await resp.blob();
          finalExt = 'mp4';
        }
      } catch (err) {
        console.warn('FFmpeg conversion failed, downloading WebM:', err);
      }
    }

    const fileName = `${safeName}.${finalExt}`;
    this._triggerDownload(finalBlob, fileName);
    this.isExporting = false;
    onProgress({ phase: 'done', percent: 100, elapsed: clipDuration, total: clipDuration, fileName });
    return { fileName, ext: finalExt, size: finalBlob.size };
  }

  _triggerDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}
