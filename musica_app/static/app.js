/**
 * MUSICA Studio — Main Application Controller
 */

import { AudioEngine } from './audio.js';
import { SurrealVisualEngine, VISUAL_MODES, PALETTES } from './visualizers.js';
import { VideoExporter, FORM_FACTORS, pickSupportedMimeType } from './exporter.js';

const audio = new AudioEngine();
const visual = new SurrealVisualEngine();
const exporter = new VideoExporter(audio, visual);

const state = {
  formatId: 'tiktok',
  quality: 'hd',
  fps: 60,
  sensitivity: 1.2,
  overlayPos: 'bottom',
  ffmpegAvailable: false,
  isScrubbing: false,
};

// DOM Elements
const $ = (id) => document.getElementById(id);
const canvas = $('visualCanvas');
const ctx = canvas.getContext('2d', { alpha: false });
const canvasFrame = $('canvasFrame');
const stageWrap = $('dropZone');
const stageBadge = $('stageBadge');
const emptyHint = $('emptyHint');

const patternGrid = $('patternGrid');
const paletteGrid = $('paletteGrid');
const formatList = $('formatList');

const playPauseBtn = $('playPauseBtn');
const playIcon = $('playIcon');
const scrubber = $('scrubber');
const timeCurrent = $('timeCurrent');
const timeTotal = $('timeTotal');
const nowPlayingTitle = $('nowPlayingTitle');
const volumeSlider = $('volumeSlider');

const overlayTitle = $('overlayTitle');
const overlayArtist = $('overlayArtist');
const overlayInputs = $('overlayInputs');

const clipStart = $('clipStart');
const clipEnd = $('clipEnd');
const muteDuringExport = $('muteDuringExport');
const codecBadge = $('codecBadge');

const exportBtn = $('exportBtn');
const topExportBtn = $('topExportBtn');
const exportProgressBox = $('exportProgressBox');
const exportPhaseText = $('exportPhaseText');
const exportPctText = $('exportPctText');
const exportProgressFill = $('exportProgressFill');
const exportTimeText = $('exportTimeText');
const cancelExportBtn = $('cancelExportBtn');
const toastEl = $('toast');

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

let toastTimer = null;
function showToast(msg, ms = 3200) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
}

function getSelectedFormat() {
  return FORM_FACTORS.find((f) => f.id === state.formatId) || FORM_FACTORS[0];
}

function getExportDimensions() {
  const fmt = getSelectedFormat();
  return state.quality === 'hd' ? fmt.hd : fmt.fast;
}

/* =========================================================================
   BUILD DYNAMIC UI GRIDS
   ========================================================================= */
function initUI() {
  // 1. Visualization Patterns
  patternGrid.innerHTML = '';
  for (const mode of VISUAL_MODES) {
    const btn = document.createElement('button');
    btn.className = `pattern-card${mode.id === visual.mode ? ' active' : ''}`;
    btn.dataset.mode = mode.id;
    btn.innerHTML = `
      <div class="pattern-head"><span class="pattern-icon">${mode.icon}</span> ${mode.name}</div>
      <div class="pattern-sub">${mode.subtitle}</div>
    `;
    btn.addEventListener('click', () => {
      visual.mode = mode.id;
      patternGrid.querySelectorAll('.pattern-card').forEach((c) => c.classList.remove('active'));
      btn.classList.add('active');
    });
    patternGrid.appendChild(btn);
  }

  // 2. Surreal Color Palettes
  paletteGrid.innerHTML = '';
  for (const [id, pal] of Object.entries(PALETTES)) {
    const btn = document.createElement('button');
    btn.className = `palette-btn${id === visual.paletteId ? ' active' : ''}`;
    const stops = pal.colors.map((c) => `rgb(${c[0]},${c[1]},${c[2]})`).join(', ');
    btn.innerHTML = `
      <span class="swatch" style="background: linear-gradient(90deg, ${stops})"></span>
      <span>${pal.name}</span>
    `;
    btn.addEventListener('click', () => {
      visual.paletteId = id;
      paletteGrid.querySelectorAll('.palette-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
    paletteGrid.appendChild(btn);
  }

  // 3. Social Media Form Factors
  formatList.innerHTML = '';
  for (const fmt of FORM_FACTORS) {
    const btn = document.createElement('button');
    btn.className = `format-card${fmt.id === state.formatId ? ' active' : ''}`;
    btn.dataset.format = fmt.id;
    btn.innerHTML = `
      <div>
        <div class="format-title">${fmt.name}</div>
        <div class="format-platforms">${fmt.platforms}</div>
      </div>
      <span class="format-badge">${fmt.badge}</span>
    `;
    btn.addEventListener('click', () => {
      state.formatId = fmt.id;
      formatList.querySelectorAll('.format-card').forEach((c) => c.classList.remove('active'));
      btn.classList.add('active');
      resizeStage();
    });
    formatList.appendChild(btn);
  }
}

/* =========================================================================
   ASPECT-RATIO STAGE SIZING
   ========================================================================= */
function resizeStage() {
  const fmt = getSelectedFormat();
  const dims = getExportDimensions();
  const aspect = dims.w / dims.h;

  const availW = Math.max(260, stageWrap.clientWidth - 28);
  const availH = Math.max(260, stageWrap.clientHeight - 44);

  let frameW, frameH;
  if (availW / availH > aspect) {
    frameH = availH;
    frameW = Math.round(frameH * aspect);
  } else {
    frameW = availW;
    frameH = Math.round(frameW / aspect);
  }

  canvasFrame.style.width = `${frameW}px`;
  canvasFrame.style.height = `${frameH}px`;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(320, Math.round(frameW * dpr));
  canvas.height = Math.max(320, Math.round(frameH * dpr));

  stageBadge.textContent = `${fmt.badge} · ${dims.w}×${dims.h} · ${fmt.name}`;
}

window.addEventListener('resize', resizeStage);

/* =========================================================================
   AUDIO LOADING, DRAG-AND-DROP & TRANSPORT
   ========================================================================= */
async function handleAudioFile(file) {
  if (!file) return;
  try {
    showToast(`Loading "${file.name}"…`, 1800);
    const info = await audio.loadFile(file);
    onTrackReady(info);
    await audio.play();
    updatePlayIcon();
    showToast(`Now playing: ${info.trackName}`);
  } catch (err) {
    showToast(err.message || 'Failed to load audio file.', 4000);
  }
}

async function handleDemoTrack() {
  try {
    showToast('Synthesizing surreal demo track…', 1500);
    const info = await audio.loadDemoTrack();
    onTrackReady(info);
    await audio.play();
    updatePlayIcon();
    showToast('Playing built-in surreal demo track ♫');
  } catch (err) {
    showToast('Could not start demo track.', 3500);
  }
}

function onTrackReady(info) {
  emptyHint.classList.add('hidden');
  playPauseBtn.disabled = false;
  scrubber.disabled = false;
  nowPlayingTitle.textContent = info.artistName
    ? `${info.trackName} — ${info.artistName}`
    : info.trackName;
  timeTotal.textContent = formatTime(info.duration);

  overlayTitle.value = info.trackName;
  overlayArtist.value = info.artistName;

  clipStart.value = '0';
  clipEnd.value = Math.floor(info.duration).toString();
  clipEnd.max = Math.ceil(info.duration).toString();
  clipStart.max = Math.max(0, Math.floor(info.duration) - 1).toString();

  // Reset clip chips to Full
  document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
  document.querySelector('.chip[data-clip="full"]')?.classList.add('active');
}

function updatePlayIcon() {
  playIcon.textContent = audio.isPlaying ? '⏸' : '▶';
}

$('audioFileInput').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) handleAudioFile(file);
  e.target.value = '';
});

$('demoTrackBtn').addEventListener('click', handleDemoTrack);
$('emptyDemoLink').addEventListener('click', handleDemoTrack);

// Drag & Drop anywhere on stage
['dragenter', 'dragover'].forEach((evt) => {
  stageWrap.addEventListener(evt, (e) => {
    e.preventDefault();
    stageWrap.classList.add('drag-active');
  });
});
['dragleave', 'drop'].forEach((evt) => {
  stageWrap.addEventListener(evt, (e) => {
    e.preventDefault();
    stageWrap.classList.remove('drag-active');
  });
});
stageWrap.addEventListener('drop', (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) handleAudioFile(file);
});

playPauseBtn.addEventListener('click', async () => {
  if (!audio.hasTrack || exporter.isExporting) return;
  if (audio.isPlaying) audio.pause();
  else await audio.play();
  updatePlayIcon();
});

audio.audioEl.addEventListener('ended', updatePlayIcon);
audio.audioEl.addEventListener('pause', updatePlayIcon);
audio.audioEl.addEventListener('play', updatePlayIcon);

scrubber.addEventListener('input', () => {
  state.isScrubbing = true;
  if (audio.duration > 0) {
    const t = (Number(scrubber.value) / 1000) * audio.duration;
    timeCurrent.textContent = formatTime(t);
  }
});
scrubber.addEventListener('change', () => {
  if (audio.duration > 0) {
    audio.seek((Number(scrubber.value) / 1000) * audio.duration);
  }
  state.isScrubbing = false;
});

volumeSlider.addEventListener('input', () => {
  audio.setVolume(Number(volumeSlider.value));
});

/* =========================================================================
   CONTROLS, OVERLAY, CLIP PRESETS & SHORTCUTS
   ========================================================================= */
function bindSlider(id, labelId, suffix, onChange) {
  const el = $(id);
  const lbl = $(labelId);
  const update = () => {
    const v = Number(el.value);
    lbl.textContent = suffix === '%' ? `${Math.round(v * 100)}%` : `${v.toFixed(2).replace(/0$/, '')}${suffix}`;
    onChange(v);
  };
  el.addEventListener('input', update);
  update();
}

bindSlider('ctrlSensitivity', 'valSensitivity', 'x', (v) => (state.sensitivity = v));
bindSlider('ctrlDensity', 'valDensity', 'x', (v) => (visual.density = v));
bindSlider('ctrlSpeed', 'valSpeed', 'x', (v) => (visual.speed = v));
bindSlider('ctrlTrail', 'valTrail', '%', (v) => (visual.trail = v));
bindSlider('ctrlGlow', 'valGlow', 'x', (v) => (visual.glow = v));

$('resetControlsBtn').addEventListener('click', () => {
  const defaults = {
    ctrlSensitivity: 1.2,
    ctrlDensity: 1.0,
    ctrlSpeed: 1.0,
    ctrlTrail: 0.78,
    ctrlGlow: 1.1,
  };
  for (const [id, val] of Object.entries(defaults)) {
    const el = $(id);
    el.value = val;
    el.dispatchEvent(new Event('input'));
  }
  showToast('Motion & particle controls reset');
});

// Overlay position segmented control
$('overlayPosGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  state.overlayPos = btn.dataset.pos;
  $('overlayPosGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  overlayInputs.classList.toggle('hidden', state.overlayPos === 'none');
});

// Quality segmented control
$('qualityGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  state.quality = btn.dataset.quality;
  $('qualityGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  resizeStage();
});

// FPS segmented control
$('fpsGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  state.fps = Number(btn.dataset.fps);
  $('fpsGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
});

// Clip length preset chips
document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    const dur = audio.duration || 30;
    const start = Math.max(0, Number(clipStart.value) || 0);
    if (chip.dataset.clip === 'full') {
      clipStart.value = '0';
      clipEnd.value = Math.floor(dur).toString();
    } else {
      const len = Number(chip.dataset.clip);
      clipEnd.value = Math.min(Math.ceil(dur), Math.round(start + len)).toString();
    }
  });
});

// Fullscreen preview
$('fullscreenBtn').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    canvasFrame.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.code === 'Space' && audio.hasTrack && !exporter.isExporting) {
    e.preventDefault();
    playPauseBtn.click();
  } else if (e.key.toLowerCase() === 'f') {
    $('fullscreenBtn').click();
  }
});

/* =========================================================================
   VIDEO EXPORT (VISUALIZATION + SONG AUDIO)
   ========================================================================= */
async function startExport() {
  if (!audio.hasTrack) {
    showToast('Upload an MP3/audio file or click "Demo Track" first!', 3500);
    return;
  }
  if (exporter.isExporting) return;

  const fmt = getSelectedFormat();
  const dims = getExportDimensions();
  const start = Math.max(0, Number(clipStart.value) || 0);
  const endVal = Number(clipEnd.value);
  const end = endVal > start ? endVal : audio.duration;

  const baseName = `${overlayTitle.value || audio.trackName || 'musica'}-${visual.mode}-${fmt.badge.replace(':', 'x')}`;

  exportBtn.disabled = true;
  topExportBtn.disabled = true;
  exportProgressBox.classList.remove('hidden');
  exportProgressFill.style.width = '0%';
  exportPctText.textContent = '0%';
  exportPhaseText.textContent = 'Recording visualization + audio…';

  try {
    const result = await exporter.exportVideo({
      width: dims.w,
      height: dims.h,
      fps: state.fps,
      startTime: start,
      endTime: end,
      sensitivity: state.sensitivity,
      muteSpeakers: muteDuringExport.checked,
      ffmpegAvailable: state.ffmpegAvailable,
      filenameBase: baseName,
      overlayConfig:
        state.overlayPos === 'none'
          ? null
          : {
              position: state.overlayPos,
              title: overlayTitle.value.trim(),
              artist: overlayArtist.value.trim(),
            },
      onFrame: (exportCanvas) => {
        // Mirror the exact exported HD frame onto the preview stage
        ctx.drawImage(exportCanvas, 0, 0, canvas.width, canvas.height);
      },
      onProgress: ({ phase, percent, elapsed, total, fileName }) => {
        exportProgressFill.style.width = `${Math.round(percent)}%`;
        exportPctText.textContent = `${Math.round(percent)}%`;
        exportTimeText.textContent = `${formatTime(elapsed)} / ${formatTime(total)}`;
        if (phase === 'converting') {
          exportPhaseText.textContent = 'Transcoding to H.264 MP4 via FFmpeg…';
        } else if (phase === 'done') {
          exportPhaseText.textContent = `Downloaded ${fileName}`;
        }
      },
    });

    if (result) {
      showToast(`Video downloaded: ${result.fileName}`, 4500);
    }
  } catch (err) {
    showToast(err.message || 'Export failed.', 4500);
  } finally {
    exportBtn.disabled = false;
    topExportBtn.disabled = false;
    setTimeout(() => {
      if (!exporter.isExporting) exportProgressBox.classList.add('hidden');
    }, 2600);
  }
}

exportBtn.addEventListener('click', startExport);
topExportBtn.addEventListener('click', startExport);
cancelExportBtn.addEventListener('click', () => {
  exporter.cancel();
  exportProgressBox.classList.add('hidden');
  exportBtn.disabled = false;
  topExportBtn.disabled = false;
  showToast('Export cancelled');
});

/* =========================================================================
   BACKEND CAPABILITY CHECK (FFMPEG + NATIVE MP4)
   ========================================================================= */
async function checkServerCapabilities() {
  const browserSupport = pickSupportedMimeType();
  try {
    const res = await fetch('/api/status');
    if (res.ok) {
      const data = await res.json();
      state.ffmpegAvailable = Boolean(data.ffmpeg);
    }
  } catch (_) {}

  if (browserSupport.ext === 'mp4') {
    codecBadge.textContent = '✓ Native MP4 (H.264 + AAC) ready — direct upload for TikTok, Shorts, Reels & Facebook.';
  } else if (state.ffmpegAvailable) {
    codecBadge.textContent = '✓ Local FFmpeg detected — exports auto-convert to H.264 MP4 for social media.';
  } else {
    codecBadge.textContent = 'ℹ Exports WebM (VP9 + Opus). For auto-MP4 conversion, install FFmpeg: brew install ffmpeg';
  }
}

/* =========================================================================
   MAIN LIVE PREVIEW LOOP
   ========================================================================= */
let lastFrameTs = performance.now();
function previewLoop(now) {
  const dt = (now - lastFrameTs) / 1000;
  lastFrameTs = now;

  if (!exporter.isExporting) {
    const sample = audio.sample(state.sensitivity, now / 1000);
    const overlay =
      state.overlayPos === 'none' || !audio.hasTrack
        ? null
        : {
            position: state.overlayPos,
            title: overlayTitle.value.trim(),
            artist: overlayArtist.value.trim(),
            currentTime: audio.currentTime,
            duration: audio.duration,
          };

    visual.render(ctx, canvas.width, canvas.height, sample, dt, overlay);

    if (audio.hasTrack && !state.isScrubbing && audio.duration > 0) {
      timeCurrent.textContent = formatTime(audio.currentTime);
      scrubber.value = Math.round((audio.currentTime / audio.duration) * 1000);
    }
  }

  requestAnimationFrame(previewLoop);
}

// Boot
initUI();
resizeStage();
checkServerCapabilities();
requestAnimationFrame(previewLoop);
