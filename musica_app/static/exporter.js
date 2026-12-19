/**
 * MUSICA Video Exporter
 * Captures full-HD visualization canvas + lossless Web Audio stereo stream
 * into social-media-ready video files (native MP4 or WebM + optional local FFmpeg MP4 conversion).
 */

export const FORM_FACTORS = [
  {
    id: 'tiktok',
    name: 'TikTok / Shorts / Reels',
    badge: '9:16',
    platforms: 'TikTok · YouTube Shorts · IG Reels',
    hd: { w: 1080, h: 1920 },
    fast: { w: 720, h: 1280 },
  },
  {
    id: 'youtube',
    name: 'YouTube / Widescreen',
    badge: '16:9',
    platforms: 'YouTube · X · Facebook Video',
    hd: { w: 1920, h: 1080 },
    fast: { w: 1280, h: 720 },
  },
  {
    id: 'instagram_square',
    name: 'Instagram / Feed Square',
    badge: '1:1',
    platforms: 'Instagram · Facebook · LinkedIn',
    hd: { w: 1080, h: 1080 },
    fast: { w: 720, h: 720 },
  },
  {
    id: 'facebook_portrait',
    name: 'Facebook / IG Portrait',
    badge: '4:5',
    platforms: 'Facebook Feed · Instagram Portrait',
    hd: { w: 1080, h: 1350 },
    fast: { w: 720, h: 900 },
  },
  {
    id: 'cinema',
    name: 'Cinema Ultrawide',
    badge: '21:9',
    platforms: 'Cinematic · Music Videos',
    hd: { w: 1920, h: 822 },
    fast: { w: 1280, h: 548 },
  },
];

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
   * Records the visualization + audio into a downloadable video file.
   */
  async exportVideo({
    width,
    height,
    fps = 60,
    startTime = 0,
    endTime = null,
    sensitivity = 1.0,
    overlayConfig = null,
    muteSpeakers = false,
    ffmpegAvailable = false,
    filenameBase = 'musica-visual',
    onProgress = () => {},
    onFrame = null,
  }) {
    if (this.isExporting) throw new Error('An export is already in progress.');
    if (!this.audio.hasTrack) throw new Error('Please upload a song or load the demo track first.');

    this.isExporting = true;
    this.cancelled = false;

    const totalDur = this.audio.duration;
    const safeStart = Math.max(0, Math.min(totalDur - 0.5, startTime));
    const safeEnd = endTime && endTime > safeStart ? Math.min(totalDur, endTime) : totalDur;
    const clipDuration = Math.max(0.5, safeEnd - safeStart);

    // Offscreen high-res export canvas
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext('2d', { alpha: false });

    // Solid initial background fill so frame 0 is clean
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

    const bitsPerSecond = width * height >= 1920 * 1080 ? 11_000_000 : 7_500_000;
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

    // Prepare audio playback from clip start
    this.audio.pause();
    this.audio.seek(safeStart);
    this.audio.setSpeakerMuted(muteSpeakers);

    // Wait briefly for seek to settle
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

      const overlay = overlayConfig
        ? {
            ...overlayConfig,
            currentTime: cur,
            duration: totalDur,
          }
        : null;

      this.visual.render(ctx, width, height, sample, dt, overlay);
      if (onFrame) onFrame(exportCanvas);

      const elapsed = Math.max(0, cur - safeStart);
      const pct = Math.min(100, (elapsed / clipDuration) * 100);
      onProgress({
        phase: 'recording',
        percent: pct,
        elapsed,
        total: clipDuration,
      });

      if (cur >= safeEnd - 0.04 || this.audio.audioEl.ended) {
        this.audio.pause();
        if (this.recorder && this.recorder.state !== 'inactive') {
          this.recorder.stop();
        }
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

    let finalBlob = new Blob(chunks, { type: mime || 'video/webm' });
    let finalExt = ext;

    // If browser produced WebM and local FFmpeg is installed, transcode to crisp H.264 MP4!
    if (finalExt === 'webm' && ffmpegAvailable) {
      onProgress({ phase: 'converting', percent: 99, elapsed: clipDuration, total: clipDuration });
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
        console.warn('FFmpeg conversion failed, falling back to WebM:', err);
      }
    }

    const safeName = filenameBase.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'musica-video';
    const fileName = `${safeName}.${finalExt}`;
    this._triggerDownload(finalBlob, fileName);

    this.isExporting = false;
    onProgress({ phase: 'done', percent: 100, elapsed: clipDuration, total: clipDuration, fileName, ext: finalExt });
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
