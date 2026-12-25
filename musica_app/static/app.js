/**
 * MUSICA 3.0 | Main Studio Controller
 * 120+ Searchable Presets, Interactive Drag & Resize Visual Editor, Instant Offline Export
 */

import { AudioEngine } from './audio.js';
import { SurrealVisualEngine, PALETTES, PRESETS } from './visualizers.js';
import { CATEGORIES } from './presets.js';
import { VisualEditor, COMPONENT_TYPES, STARTER_TEMPLATES } from './editor.js';
import {
  VideoExporter,
  FORM_FACTORS,
  supportsInstantWebCodecs,
  pickSupportedMimeType,
} from './exporter.js';
import { initVisitorCounter } from './visitor-counter.js';
import { PatchGraph, PatchCanvasUI } from './patch-canvas.js';
import { iconSvg } from './icons.js';

const audio = new AudioEngine();
const visual = new SurrealVisualEngine();
const editor = new VisualEditor();
const exporter = new VideoExporter(audio, visual);
const patchGraph = new PatchGraph();

let customPresets = VisualEditor.loadCustomPresets();

const state = {
  viewMode: 'patch',
  activeTab: 'visuals',
  activeCategory: 'all',
  searchQuery: '',
  formatId: 'tiktok',
  quality: 'hd',
  fps: 30,
  exportMode: 'instant',
  videoFormat: 'mp4',
  sensitivity: 1.2,
  overlayPos: 'bottom',
  isLocalServer: false,
  ffmpegAvailable: false,
  saveDir: '',
  isScrubbing: false,
};

const $ = (id) => document.getElementById(id);
const canvas = $('visualCanvas');
const ctx = canvas.getContext('2d', { alpha: false });
const canvasFrame = $('canvasFrame');
const stageWrap = $('dropZone');
const stageBadge = $('stageBadge');
const activePresetBadge = $('activePresetBadge');
const editModePill = $('editModePill');
const editModeToggleBtn = $('editModeToggleBtn');
const emptyHint = $('emptyHint');
const visitorCounterPill = $('visitorCounterPill');
const visitorCountValue = $('visitorCountValue');
const mainWorkspace = $('mainWorkspace');
const modePatchBtn = $('modePatchBtn');
const modeStudioBtn = $('modeStudioBtn');
const themeToggleBtn = $('themeToggleBtn');
const liveMicBtn = $('liveMicBtn');
const bestDrop15Btn = $('bestDrop15Btn');
const bestDrop30Btn = $('bestDrop30Btn');
const openAboutBtn = $('openAboutBtn');
const openSupportBtn = $('openSupportBtn');
const aboutModal = $('aboutModal');
const closeAboutModalBtn = $('closeAboutModalBtn');
const aboutToSupportBtn = $('aboutToSupportBtn');
const supportModal = $('supportModal');
const closeSupportModalBtn = $('closeSupportModalBtn');
const coffeeTierGroup = $('coffeeTierGroup');
const customDonateAmount = $('customDonateAmount');
const paypalDonateBtn = $('paypalDonateBtn');
const paypalDonateAmountLabel = $('paypalDonateAmountLabel');
const ghStarCount = $('ghStarCount');
const ghForkCount = $('ghForkCount');
const modalStarCount = $('modalStarCount');
const modalForkCount = $('modalForkCount');

const categoryBar = $('categoryBar');
const presetGrid = $('presetGrid');
const presetSearch = $('presetSearch');
const clearSearchBtn = $('clearSearchBtn');
const presetCountLabel = $('presetCountLabel');
const paletteGrid = $('paletteGrid');
const formatList = $('formatList');

// Editor DOM
const templateStrip = $('templateStrip');
const undoBtn = $('undoBtn');
const redoBtn = $('redoBtn');
const propBandSelect = $('propBandSelect');
const propTargetSelect = $('propTargetSelect');
const videoFormatSelect = $('videoFormatSelect');
const componentPalette = $('componentPalette');
const layerList = $('layerList');
const layerCountPill = $('layerCountPill');
const layerPropsSection = $('layerPropsSection');
const selectedLayerTitle = $('selectedLayerTitle');
const propColor = $('propColor');
const propAccent = $('propAccent');
const propOpacity = $('propOpacity');
const valPropOpacity = $('valPropOpacity');
const propIntensity = $('propIntensity');
const valPropIntensity = $('valPropIntensity');
const propTextWrap = $('propTextWrap');
const propTextInput = $('propTextInput');
const customPresetName = $('customPresetName');

// Transport & Export DOM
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
const saveDirInput = $('saveDirInput');
const directSaveToggle = $('directSaveToggle');
const chooseFolderBtn = $('chooseFolderBtn');
const modeHelpText = $('modeHelpText');
const clipStart = $('clipStart');
const clipEnd = $('clipEnd');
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

function getAllPresets() {
  return [...customPresets, ...PRESETS];
}

function getSelectedFormat() {
  return FORM_FACTORS.find((f) => f.id === state.formatId) || FORM_FACTORS[0];
}

function getExportDimensions() {
  const fmt = getSelectedFormat();
  return state.quality === 'hd' ? fmt.hd : fmt.fast;
}

/* =========================================================================
   TAB SWITCHING & EDIT MODE
   ========================================================================= */
function setEditMode(enabled) {
  editor.editMode = enabled;
  editModeToggleBtn.classList.toggle('active-toggle', enabled);
  editModePill.classList.toggle('hidden', !enabled);
}

function switchTab(tabId) {
  state.activeTab = tabId;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-pane').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${tabId}`);
  });
  if (tabId === 'editor') setEditMode(true);
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

editModeToggleBtn.addEventListener('click', () => {
  const next = !editor.editMode;
  setEditMode(next);
  if (next) {
    setViewMode('studio');
    switchTab('editor');
  }
});

/* =========================================================================
   SEARCHABLE 120+ VISUALIZATIONS LIBRARY (BUILT-IN + MY CUSTOM)
   ========================================================================= */
function initCategories() {
  categoryBar.innerHTML = '';
  const allCats = [
    { id: 'all', name: `All (${getAllPresets().length})` },
    { id: 'custom', name: `My Custom (${customPresets.length})` },
    ...CATEGORIES.slice(1),
  ];
  for (const cat of allCats) {
    const btn = document.createElement('button');
    btn.className = `cat-pill${cat.id === state.activeCategory ? ' active' : ''}`;
    btn.textContent = cat.name;
    btn.addEventListener('click', () => {
      state.activeCategory = cat.id;
      categoryBar.querySelectorAll('.cat-pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      renderPresetGrid();
    });
    categoryBar.appendChild(btn);
  }
}

function renderPresetGrid() {
  const all = getAllPresets();
  const q = state.searchQuery.trim().toLowerCase();
  clearSearchBtn.classList.toggle('hidden', q.length === 0);

  const filtered = all.filter((p) => {
    const catOk = state.activeCategory === 'all' || p.category === state.activeCategory;
    if (!catOk) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.engine.toLowerCase().includes(q) ||
      p.palette.toLowerCase().includes(q)
    );
  });

  presetCountLabel.textContent = `${filtered.length} of ${all.length} visualizations`;
  presetGrid.innerHTML = '';

  const frag = document.createDocumentFragment();
  for (const preset of filtered) {
    const pal = PALETTES[preset.palette] || PALETTES.nebula;
    const stops = pal.colors.map((c) => `rgb(${c[0]},${c[1]},${c[2]})`).join(', ');
    const card = document.createElement('button');
    card.className = `preset-card${preset.id === visual.presetId ? ' active' : ''}`;
    card.dataset.presetId = preset.id;
    const tag = preset.isCustom
      ? `custom | ${preset.layers?.length || 0} layers`
      : `${preset.engine}${preset.params?.kaleidoscope ? ' | kaleido' : preset.params?.mirror ? ' | mirror' : ''}`;
    card.innerHTML = `
      <span class="preset-bar" style="background: linear-gradient(90deg, ${stops})"></span>
      <span class="preset-name"><span>${preset.icon}</span> ${preset.name}</span>
      <span class="preset-meta">${tag}</span>
    `;
    card.addEventListener('click', () => selectPreset(preset));
    frag.appendChild(card);
  }
  presetGrid.appendChild(frag);
}

function selectPreset(preset) {
  visual.applyPreset(preset);
  if (preset.isCustom && Array.isArray(preset.layers)) {
    editor.loadLayers(preset.layers);
  }
  activePresetBadge.textContent = `${preset.icon} ${preset.name}`;
  syncControlsFromVisual();
  presetGrid.querySelectorAll('.preset-card').forEach((c) => {
    c.classList.toggle('active', c.dataset.presetId === preset.id);
  });
}

function syncControlsFromVisual() {
  const setSlider = (id, val) => {
    const el = $(id);
    if (!el) return;
    el.value = val;
    el.dispatchEvent(new Event('input'));
  };
  setSlider('ctrlDensity', visual.density);
  setSlider('ctrlSpeed', visual.speed);
  setSlider('ctrlTrail', visual.trail);
  setSlider('ctrlGlow', visual.glow);

  paletteGrid.querySelectorAll('.palette-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.palette === visual.paletteId);
  });

  const symVal = visual.mirror ? 'mirror' : visual.kaleidoscope === 6 ? 'k6' : visual.kaleidoscope === 4 ? 'k4' : 'none';
  $('symmetryGroup').querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.sym === symVal);
  });
}

function randomizePreset() {
  const all = getAllPresets();
  const pick = all[Math.floor(Math.random() * all.length)];
  selectPreset(pick);
  showToast(`${pick.icon} ${pick.name}`, 1800);
}

presetSearch.addEventListener('input', () => {
  state.searchQuery = presetSearch.value;
  renderPresetGrid();
});
clearSearchBtn.addEventListener('click', () => {
  presetSearch.value = '';
  state.searchQuery = '';
  renderPresetGrid();
  presetSearch.focus();
});
$('randomizeBtn').addEventListener('click', randomizePreset);
$('tabRandomBtn').addEventListener('click', randomizePreset);

/* =========================================================================
   INTERACTIVE VISUAL EDITOR UI
   ========================================================================= */
function initEditorUI() {
  editor.attachCanvas(canvas);
  editor.onChange = renderEditorPanel;

  // One-click Canva Starter Templates
  templateStrip.innerHTML = '';
  for (const tpl of STARTER_TEMPLATES) {
    const btn = document.createElement('button');
    btn.className = 'template-card';
    btn.innerHTML = `<span>${tpl.name}</span><span class="template-badge">${tpl.badge}</span>`;
    btn.addEventListener('click', () => {
      setEditMode(true);
      const bgPreset = PRESETS.find((p) => p.id === tpl.presetId);
      if (bgPreset) selectPreset(bgPreset);
      editor.applyStarterTemplate(tpl);
      showToast(`Applied "${tpl.name}" template. Drag any element to customize!`);
    });
    templateStrip.appendChild(btn);
  }

  undoBtn.addEventListener('click', () => editor.undo());
  redoBtn.addEventListener('click', () => editor.redo());

  $('artworkInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await editor.setArtworkFromFile(file);
      if (!editor.layers.some((l) => l.type === 'vinyl_disc')) {
        editor.addLayer('vinyl_disc');
      }
      showToast('Album cover artwork loaded onto Vinyl Disc!');
    } catch (err) {
      showToast(err.message || 'Could not load artwork image.');
    }
    e.target.value = '';
  });

  // Component Palette Buttons (bespoke geometric icons)
  componentPalette.innerHTML = '';
  for (const spec of COMPONENT_TYPES) {
    const btn = document.createElement('button');
    btn.className = 'comp-btn';
    btn.innerHTML = `<span class="comp-icon">${iconSvg(spec.type)}</span><span>${spec.name}</span>`;
    btn.addEventListener('click', () => {
      setEditMode(true);
      const pal = PALETTES[visual.paletteId] || PALETTES.nebula;
      const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
      editor.addLayer(spec.type, {
        color: toHex(pal.colors[0]),
        accent: toHex(pal.colors[1]),
      });
      showToast(`Added ${spec.name}. Drag or resize on canvas`, 2200);
    });
    componentPalette.appendChild(btn);
  }

  $('clearLayersBtn').addEventListener('click', () => {
    editor.clearLayers();
    showToast('Cleared custom layers');
  });

  $('centerLayerBtn').addEventListener('click', () => {
    if (!editor.selectedLayer) return;
    editor.updateLayer(editor.selectedLayer.id, { x: 0.5, y: 0.5 });
  });

  $('dupLayerBtn').addEventListener('click', () => {
    if (editor.selectedLayer) editor.duplicateLayer(editor.selectedLayer.id);
  });

  $('delLayerBtn').addEventListener('click', () => {
    if (editor.selectedLayer) editor.removeLayer(editor.selectedLayer.id);
  });

  propColor.addEventListener('input', () => {
    if (editor.selectedLayer) editor.updateLayer(editor.selectedLayer.id, { color: propColor.value });
  });
  propAccent.addEventListener('input', () => {
    if (editor.selectedLayer) editor.updateLayer(editor.selectedLayer.id, { accent: propAccent.value });
  });
  propOpacity.addEventListener('input', () => {
    const v = Number(propOpacity.value);
    valPropOpacity.textContent = `${Math.round(v * 100)}%`;
    if (editor.selectedLayer) editor.updateLayer(editor.selectedLayer.id, { opacity: v });
  });
  propIntensity.addEventListener('input', () => {
    const v = Number(propIntensity.value);
    valPropIntensity.textContent = `${v.toFixed(2).replace(/0$/, '')}x`;
    if (editor.selectedLayer) editor.updateLayer(editor.selectedLayer.id, { intensity: v });
  });
  propTextInput.addEventListener('input', () => {
    if (editor.selectedLayer) editor.updateLayer(editor.selectedLayer.id, { text: propTextInput.value });
  });

  propBandSelect.addEventListener('change', () => {
    if (editor.selectedLayer) editor.updateLayer(editor.selectedLayer.id, { band: propBandSelect.value }, true);
  });

  propTargetSelect.addEventListener('change', () => {
    if (editor.selectedLayer) editor.updateLayer(editor.selectedLayer.id, { mapTarget: propTargetSelect.value }, true);
  });

  $('propStyleGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn || !editor.selectedLayer) return;
    editor.updateLayer(editor.selectedLayer.id, { style: btn.dataset.style });
  });

  // Save Custom Visualization Preset
  $('saveCustomPresetBtn').addEventListener('click', () => {
    const name = customPresetName.value.trim() || `Custom Design ${customPresets.length + 1}`;
    const preset = {
      id: `custom-${Date.now().toString(36)}`,
      name,
      category: 'custom',
      engine: visual.mode,
      palette: visual.paletteId,
      icon: '✎',
      isCustom: true,
      params: {
        variant: visual.variant,
        folds: visual.folds,
        speed: visual.speed,
        density: visual.density,
        trail: visual.trail,
        glow: visual.glow,
        mirror: visual.mirror,
        kaleidoscope: visual.kaleidoscope,
      },
      layers: editor.serializeLayers(),
    };
    customPresets = VisualEditor.saveCustomPreset(preset);
    customPresetName.value = '';
    initCategories();
    renderPresetGrid();
    showToast(`Saved "${name}" to your searchable Visuals library!`);
  });

  renderEditorPanel();
}

function renderEditorPanel() {
  layerCountPill.textContent = String(editor.layers.length);
  undoBtn.disabled = !editor.canUndo;
  redoBtn.disabled = !editor.canRedo;

  if (editor.layers.length === 0) {
    layerList.innerHTML = '<div class="empty-layers">No custom layers yet. Pick a Starter Template or click any component above.</div>';
  } else {
    layerList.innerHTML = '';
    for (let i = editor.layers.length - 1; i >= 0; i--) {
      const layer = editor.layers[i];
      const row = document.createElement('div');
      row.className = `layer-item${layer.id === editor.selectedId ? ' active' : ''}`;
      row.innerHTML = `
        <span class="layer-name">${layer.name}</span>
        <div class="layer-actions">
          <button class="mini-icon-btn${layer.locked ? '' : ' muted'}" data-act="lock" title="Lock/Unlock position">🔒</button>
          <button class="mini-icon-btn${layer.visible ? '' : ' muted'}" data-act="vis" title="Toggle visibility">👁</button>
          <button class="mini-icon-btn" data-act="up" title="Bring forward">↑</button>
          <button class="mini-icon-btn" data-act="down" title="Send backward">↓</button>
          <button class="mini-icon-btn" data-act="del" title="Remove">×</button>
        </div>
      `;
      row.addEventListener('click', (e) => {
        const actBtn = e.target.closest('[data-act]');
        if (actBtn) {
          e.stopPropagation();
          const act = actBtn.dataset.act;
          if (act === 'lock') editor.updateLayer(layer.id, { locked: !layer.locked }, true);
          else if (act === 'vis') editor.updateLayer(layer.id, { visible: !layer.visible }, true);
          else if (act === 'up') editor.moveLayerOrder(layer.id, 1);
          else if (act === 'down') editor.moveLayerOrder(layer.id, -1);
          else if (act === 'del') editor.removeLayer(layer.id);
          return;
        }
        editor.selectedId = layer.id;
        renderEditorPanel();
      });
      layerList.appendChild(row);
    }
  }

  const sel = editor.selectedLayer;
  layerPropsSection.classList.toggle('hidden', !sel);
  if (!sel) return;

  selectedLayerTitle.textContent = `${sel.name} Properties`;
  propColor.value = sel.color || '#a78bfa';
  propAccent.value = sel.accent || '#22d3ee';
  propOpacity.value = sel.opacity;
  valPropOpacity.textContent = `${Math.round(sel.opacity * 100)}%`;
  propIntensity.value = sel.intensity;
  valPropIntensity.textContent = `${sel.intensity.toFixed(2).replace(/0$/, '')}x`;
  propBandSelect.value = sel.band || 'bass';
  propTargetSelect.value = sel.mapTarget || 'scale';

  $('propStyleGroup').querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.style === sel.style);
  });

  const hasText = sel.type === 'custom_text' || sel.type === 'title_card' || sel.type === 'kinetic_text';
  propTextWrap.classList.toggle('hidden', !hasText);
  if (hasText) propTextInput.value = sel.text || '';
}

/* =========================================================================
   PALETTES & FORMATS
   ========================================================================= */
function initPalettesAndFormats() {
  paletteGrid.innerHTML = '';
  for (const [id, pal] of Object.entries(PALETTES)) {
    const btn = document.createElement('button');
    btn.className = `palette-btn${id === visual.paletteId ? ' active' : ''}`;
    btn.dataset.palette = id;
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
   STAGE ASPECT-RATIO SIZING
   ========================================================================= */
function resizeStage() {
  const fmt = getSelectedFormat();
  const dims = getExportDimensions();
  const aspect = dims.w / dims.h;

  const availW = Math.max(260, stageWrap.clientWidth - 28);
  const availH = Math.max(260, stageWrap.clientHeight - 48);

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

  stageBadge.textContent = `${fmt.badge} | ${dims.w}×${dims.h} | ${fmt.name}`;
}

window.addEventListener('resize', resizeStage);

/* =========================================================================
   AUDIO LOADING & TRANSPORT
   ========================================================================= */
async function decomposeAndPatchLoadedTrack(info) {
  const profile = await audio.analyzeSongProfile();
  patchUI.renderSongProfile(profile, info?.trackName || '');
  if (!patchGraph.userCustomized) {
    patchGraph.smartAutoMap(profile, PRESETS, PALETTES);
    compilePatchGraph(false);
    patchUI.render(profile);
    if (profile) {
      showToast(`Decomposed "${info.trackName}": ${profile.bpm} BPM, ${profile.dominantNote}, ${profile.profileTag}`, 3600);
    }
  } else {
    patchUI.render(profile);
  }
}

async function handleAudioFile(file) {
  if (!file) return;
  try {
    showToast(`Loading "${file.name}"...`, 1800);
    const info = await audio.loadFile(file);
    onTrackReady(info);
    await audio.play();
    updatePlayIcon();
    showToast(`Now playing: ${info.trackName}`);
    decomposeAndPatchLoadedTrack(info);
  } catch (err) {
    showToast(err.message || 'Failed to load audio file.', 4000);
  }
}

async function handleDemoTrack() {
  try {
    showToast('Synthesizing surreal demo track...', 1500);
    const info = await audio.loadDemoTrack();
    onTrackReady(info);
    await audio.play();
    updatePlayIcon();
    showToast('Playing built-in surreal demo track ♫');
    decomposeAndPatchLoadedTrack(info);
  } catch (err) {
    showToast('Could not start demo track.', 3500);
  }
}

function onTrackReady(info) {
  emptyHint.classList.add('hidden');
  playPauseBtn.disabled = false;
  scrubber.disabled = false;
  nowPlayingTitle.textContent = info.artistName ? `${info.trackName} by ${info.artistName}` : info.trackName;
  timeTotal.textContent = formatTime(info.duration);

  overlayTitle.value = info.trackName;
  overlayArtist.value = info.artistName;

  clipStart.value = '0';
  clipEnd.value = Math.floor(info.duration).toString();
  clipEnd.max = Math.ceil(info.duration).toString();
  clipStart.max = Math.max(0, Math.floor(info.duration) - 1).toString();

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
  if (audio.duration > 0) timeCurrent.textContent = formatTime((Number(scrubber.value) / 1000) * audio.duration);
});
scrubber.addEventListener('change', () => {
  if (audio.duration > 0) audio.seek((Number(scrubber.value) / 1000) * audio.duration);
  state.isScrubbing = false;
});
volumeSlider.addEventListener('input', () => audio.setVolume(Number(volumeSlider.value)));

/* =========================================================================
   STYLE, FORMAT, FOLDER PICKER & SHORTCUTS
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
  const cur = getAllPresets().find((p) => p.id === visual.presetId) || PRESETS[0];
  selectPreset(cur);
  showToast('Controls reset to preset defaults');
});

$('symmetryGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  const s = btn.dataset.sym;
  visual.mirror = s === 'mirror';
  visual.kaleidoscope = s === 'k4' ? 4 : s === 'k6' ? 6 : 0;
  $('symmetryGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
});

$('overlayPosGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  state.overlayPos = btn.dataset.pos;
  $('overlayPosGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  overlayInputs.classList.toggle('hidden', state.overlayPos === 'none');
});

$('safeZoneGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  editor.safeZone = btn.dataset.zone;
  $('safeZoneGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
});

videoFormatSelect.addEventListener('change', () => {
  state.videoFormat = videoFormatSelect.value;
});

$('copySocialCaptionBtn').addEventListener('click', async () => {
  const title = overlayTitle.value.trim() || audio.trackName || 'New Track';
  const artist = overlayArtist.value.trim() || audio.artistName || '';
  const fmt = getSelectedFormat();
  const tags =
    fmt.id === 'tiktok'
      ? '#musicvisualizer #newmusic #fyp #surrealart #musica'
      : fmt.id === 'youtube'
      ? '#MusicVisualizer #AudioReactive #VisualArt #MUSICA'
      : '#musicvideo #audiovisual #indiemusic #surreal #musica';
  const caption = `${title}${artist ? ` by ${artist}` : ''}\nVisualized with MUSICA Studio ✦\n${tags}`;
  try {
    await navigator.clipboard.writeText(caption);
    showToast('Copied social caption & hashtags to clipboard!');
  } catch (_) {
    showToast(caption, 5000);
  }
});

$('qualityGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  state.quality = btn.dataset.quality;
  $('qualityGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  resizeStage();
});

$('fpsGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  state.fps = Number(btn.dataset.fps);
  $('fpsGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
});

$('exportModeGroup').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  state.exportMode = btn.dataset.mode;
  $('exportModeGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  modeHelpText.textContent =
    state.exportMode === 'instant'
      ? 'Renders offline faster than real-time, so there is no need to wait for the song to play.'
      : 'Records live in real time while playing the song.';
});

chooseFolderBtn.addEventListener('click', async () => {
  chooseFolderBtn.disabled = true;
  try {
    const res = await fetch('/api/pick-folder', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      if (data.folder) {
        state.saveDir = data.folder;
        saveDirInput.value = data.folder;
        directSaveToggle.checked = true;
        showToast(`Save folder: ${data.folder}`);
      }
    }
  } catch (_) {
    showToast('Could not open folder picker. Type a path manually.', 3500);
  } finally {
    chooseFolderBtn.disabled = false;
  }
});

saveDirInput.addEventListener('input', () => (state.saveDir = saveDirInput.value.trim()));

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

$('fullscreenBtn').addEventListener('click', () => {
  if (!document.fullscreenElement) canvasFrame.requestFullscreen?.();
  else document.exitFullscreen?.();
});

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) editor.redo();
    else editor.undo();
    return;
  }
  if (e.code === 'Space' && audio.hasTrack && !exporter.isExporting) {
    e.preventDefault();
    playPauseBtn.click();
  } else if (e.key.toLowerCase() === 'f') {
    $('fullscreenBtn').click();
  } else if (e.key.toLowerCase() === 'r') {
    randomizePreset();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && editor.editMode && editor.selectedLayer) {
    e.preventDefault();
    editor.removeLayer(editor.selectedLayer.id);
  }
});

/* =========================================================================
   INSTANT EXPORT FLOW (INCLUDING CUSTOM EDITOR LAYERS)
   ========================================================================= */
async function startExport() {
  if (!audio.hasTrack) {
    showToast('Upload an MP3/audio file or click "Demo" first!', 3500);
    return;
  }
  if (exporter.isExporting) return;

  setEditMode(false);
  switchTab('export');

  const fmt = getSelectedFormat();
  const dims = getExportDimensions();
  const start = Math.max(0, Number(clipStart.value) || 0);
  const endVal = Number(clipEnd.value);
  const end = endVal > start ? endVal : audio.duration;
  const targetDir =
    state.isLocalServer && directSaveToggle.checked ? (saveDirInput.value.trim() || state.saveDir) : '';
  const baseName = `${overlayTitle.value || audio.trackName || 'musica'}-${visual.presetId}-${fmt.badge.replace(':', 'x')}`;

  exportBtn.disabled = true;
  topExportBtn.disabled = true;
  exportProgressBox.classList.remove('hidden');
  exportProgressFill.style.width = '0%';
  exportPctText.textContent = '0%';
  exportPhaseText.textContent = 'Analyzing audio offline…';

  try {
    const result = await exporter.exportVideo({
      mode: state.exportMode,
      width: dims.w,
      height: dims.h,
      fps: state.fps,
      startTime: start,
      endTime: end,
      sensitivity: state.sensitivity,
      editor,
      ffmpegAvailable: state.ffmpegAvailable,
      videoFormat: state.videoFormat,
      saveDir: targetDir,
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
        ctx.drawImage(exportCanvas, 0, 0, canvas.width, canvas.height);
      },
      onProgress: ({ phase, percent, elapsed, total, speedMult, fileName, savedPath }) => {
        exportProgressFill.style.width = `${Math.round(percent)}%`;
        exportPctText.textContent = `${Math.round(percent)}%`;
        exportTimeText.textContent = `${formatTime(elapsed)} / ${formatTime(total)}`;
        if (phase === 'analyzing') exportPhaseText.textContent = 'Analyzing audio spectrum offline…';
        else if (phase === 'audio') exportPhaseText.textContent = 'Encoding stereo audio track…';
        else if (phase === 'turbo') exportPhaseText.textContent = `⚡ Instant render (${speedMult}× real-time)…`;
        else if (phase === 'muxing') exportPhaseText.textContent = 'Packaging video + audio…';
        else if (phase === 'converting') exportPhaseText.textContent = 'Transcoding to H.264 MP4…';
        else if (phase === 'saving') exportPhaseText.textContent = 'Saving to selected folder…';
        else if (phase === 'recording') exportPhaseText.textContent = 'Recording live…';
        else if (phase === 'done') exportPhaseText.textContent = savedPath ? `Saved to ${savedPath}` : `Downloaded ${fileName}`;
      },
    });

    if (result) {
      showToast(result.savedPath ? `✓ Saved to ${result.savedPath}` : `✓ Downloaded: ${result.fileName}`, 5000);
    }
  } catch (err) {
    showToast(err.message || 'Export failed.', 4500);
  } finally {
    exportBtn.disabled = false;
    topExportBtn.disabled = false;
    setTimeout(() => {
      if (!exporter.isExporting) exportProgressBox.classList.add('hidden');
    }, 3500);
  }
}

exportBtn.addEventListener('click', startExport);
topExportBtn.addEventListener('click', () => {
  setViewMode('studio');
  switchTab('export');
  startExport();
});
cancelExportBtn.addEventListener('click', () => {
  exporter.cancel();
  exportProgressBox.classList.add('hidden');
  exportBtn.disabled = false;
  topExportBtn.disabled = false;
  showToast('Export cancelled');
});

/* =========================================================================
   WORKSPACE MODE SWITCH & PATCH STUDIO COMPILER
   ========================================================================= */
function setViewMode(mode) {
  state.viewMode = mode === 'studio' ? 'studio' : 'patch';
  mainWorkspace.classList.toggle('patch-mode', state.viewMode === 'patch');
  modePatchBtn.classList.toggle('active', state.viewMode === 'patch');
  modeStudioBtn.classList.toggle('active', state.viewMode === 'studio');
  requestAnimationFrame(() => {
    resizeStage();
    if (state.viewMode === 'patch') patchUI.drawCables();
  });
}

modePatchBtn.addEventListener('click', () => setViewMode('patch'));
modeStudioBtn.addEventListener('click', () => setViewMode('studio'));

function compilePatchGraph(notify = true) {
  const summary = patchGraph.compile(visual, editor, PRESETS);
  const preset = PRESETS.find((p) => p.id === summary.presetId);
  if (preset) {
    activePresetBadge.textContent = `${preset.icon} ${preset.name}`;
  }
  patchUI.render(audio.songProfile);
  if (notify) {
    showToast(`Compiled ${summary.connectionCount} connections into ${summary.elementCount} visual elements`, 2800);
  }
  return summary;
}

const patchUI = new PatchCanvasUI({
  graph: patchGraph,
  elements: {
    paneEl: $('patchStudioPane'),
    profileStrip: $('songProfileStrip'),
    autoMapBtn: $('autoMapBtn'),
    randomPatchBtn: $('randomPatchBtn'),
    sharePatchBtn: $('sharePatchBtn'),
    clearPatchBtn: $('clearPatchBtn'),
    compilePatchBtn: $('compilePatchBtn'),
    compileStatus: $('patchCompileStatus'),
    addNodeBtn: $('addVisualNodeBtn'),
    addNodeMenu: $('addVisualNodeMenu'),
    boardEl: $('patchBoard'),
    sizerEl: $('patchSizer'),
    stageEl: $('patchStage'),
    zoomInBtn: $('patchZoomInBtn'),
    zoomOutBtn: $('patchZoomOutBtn'),
    zoomResetBtn: $('patchZoomResetBtn'),
    fullscreenBtn: $('patchFullscreenBtn'),
    slashInput: $('patchSlashInput'),
    slashMenu: $('patchSlashMenu'),
    sourcesCol: $('patchSourcesCol'),
    nodesCol: $('patchNodesCol'),
    svgLayer: $('patchSvgLayer'),
    subConfigBox: $('patchSubConfig'),
    subNodeTitle: $('subNodeTitle'),
    subDeleteBtn: $('subDeleteBtn'),
    subTargetSelect: $('subTargetSelect'),
    subIntensity: $('subIntensity'),
    valSubIntensity: $('valSubIntensity'),
    subOpacity: $('subOpacity'),
    valSubOpacity: $('valSubOpacity'),
    subColor: $('subColor'),
    subAccent: $('subAccent'),
    subStyleGroup: $('subStyleGroup'),
    subTextWrap: $('subTextWrap'),
    subTextInput: $('subTextInput'),
  },
  onCompile: () => compilePatchGraph(true),
  onAutoMap: () => {
    patchGraph.userCustomized = false;
    patchGraph.smartAutoMap(audio.songProfile, PRESETS, PALETTES);
    compilePatchGraph(true);
  },
  onRandomize: () => {
    patchGraph.userCustomized = true;
    const result = patchGraph.randomizePatch(PRESETS, PALETTES);
    compilePatchGraph(false);
    showToast(`Surprise Patch: ${result.archetypeName} (${result.connections} links, ${result.nodes} elements)`, 3000);
  },
  onToast: (msg, ms) => showToast(msg, ms),
});

/* =========================================================================
   CAPABILITIES & LIVE PREVIEW LOOP
   ========================================================================= */
async function checkServerCapabilities() {
  const hasWebCodecs = supportsInstantWebCodecs();
  const liveSupport = pickSupportedMimeType();

  try {
    const res = await fetch('/api/status');
    const ctype = res.headers.get('content-type') || '';
    if (res.ok && ctype.includes('application/json')) {
      const data = await res.json();
      if (data && data.status === 'ok') {
        state.isLocalServer = true;
        state.ffmpegAvailable = Boolean(data.ffmpeg);
        if (data.defaultExportDir && !saveDirInput.value) {
          state.saveDir = data.defaultExportDir;
          saveDirInput.value = data.defaultExportDir;
        }
      }
    }
  } catch (_) {
    state.isLocalServer = false;
  }

  // On cloud static hosting (GitHub Pages / Cloudflare Pages), download directly in browser
  if (!state.isLocalServer) {
    directSaveToggle.checked = false;
    directSaveToggle.disabled = true;
    chooseFolderBtn.classList.add('hidden');
    saveDirInput.placeholder = 'Browser Downloads (Cloud Web App)';
    saveDirInput.disabled = true;
  }

  const parts = [];
  if (hasWebCodecs) parts.push('⚡ Instant Offline Turbo ready');
  else parts.push('ℹ Live Record mode');
  if (!state.isLocalServer) {
    parts.push('☁ Cloud Web App (100% private in-browser rendering)');
  } else if (state.ffmpegAvailable) {
    parts.push('✓ FFmpeg auto-MP4/HEVC/MOV/GIF');
  } else if (liveSupport.ext === 'mp4') {
    parts.push('✓ WebM Instant / MP4 Live');
  } else {
    parts.push('ℹ WebM (install FFmpeg for MP4/MOV/GIF)');
  }
  codecBadge.textContent = parts.join(' | ');
}

let lastFrameTs = performance.now();
function previewLoop(now) {
  const dt = (now - lastFrameTs) / 1000;
  lastFrameTs = now;

  if (!exporter.isExporting) {
    const sample = audio.sample(state.sensitivity, now / 1000);
    const trackMeta = {
      title: overlayTitle.value.trim() || audio.trackName,
      artist: overlayArtist.value.trim() || audio.artistName,
      currentTime: audio.currentTime,
      duration: audio.duration,
    };
    const overlay = state.overlayPos === 'none' || !audio.hasTrack ? null : { position: state.overlayPos, ...trackMeta };

    visual.render(ctx, canvas.width, canvas.height, sample, dt, overlay);
    editor.render(ctx, canvas.width, canvas.height, sample, dt, trackMeta, true);
    if (state.viewMode === 'patch') {
      patchUI.updateTelemetry(sample, now);
    }

    if (audio.hasTrack && !state.isScrubbing && audio.duration > 0) {
      timeCurrent.textContent = formatTime(audio.currentTime);
      scrubber.value = Math.round((audio.currentTime / audio.duration) * 1000);
    }
  }

  requestAnimationFrame(previewLoop);
}

/* =========================================================================
   CREATOR PORTFOLIO, GITHUB STATS & PAYPAL BUY ME A COFFEE
   ========================================================================= */
const PAYPAL_EMAIL = 'amilawjsrxeon@gmail.com';

function buildPayPalDonateUrl(amountUsd) {
  const cleanAmount = Math.max(1, Math.round(Number(amountUsd) || 10));
  const params = new URLSearchParams({
    business: PAYPAL_EMAIL,
    no_recurring: '0',
    item_name: 'Support MUSICA Studio by Amila Wijesooriya',
    currency_code: 'USD',
    amount: String(cleanAmount),
  });
  return `https://www.paypal.com/donate/?${params.toString()}`;
}

function setDonateAmount(val) {
  const amt = Math.max(1, Math.round(Number(val) || 10));
  customDonateAmount.value = String(amt);
  paypalDonateAmountLabel.textContent = String(amt);
  paypalDonateBtn.href = buildPayPalDonateUrl(amt);
  coffeeTierGroup.querySelectorAll('.coffee-tier-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.amount) === amt);
  });
}

function initCommunityAndSupport() {
  const closeModals = () => {
    aboutModal.classList.add('hidden');
    supportModal.classList.add('hidden');
  };

  openAboutBtn.addEventListener('click', () => {
    supportModal.classList.add('hidden');
    aboutModal.classList.remove('hidden');
  });

  openSupportBtn.addEventListener('click', () => {
    aboutModal.classList.add('hidden');
    supportModal.classList.remove('hidden');
  });

  aboutToSupportBtn.addEventListener('click', () => {
    aboutModal.classList.add('hidden');
    supportModal.classList.remove('hidden');
  });

  closeAboutModalBtn.addEventListener('click', closeModals);
  closeSupportModalBtn.addEventListener('click', closeModals);

  aboutModal.addEventListener('click', (e) => {
    if (e.target === aboutModal) closeModals();
  });
  supportModal.addEventListener('click', (e) => {
    if (e.target === supportModal) closeModals();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModals();
  });

  coffeeTierGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.coffee-tier-btn');
    if (!btn) return;
    setDonateAmount(btn.dataset.amount);
  });

  customDonateAmount.addEventListener('input', () => {
    const raw = Number(customDonateAmount.value);
    if (Number.isFinite(raw) && raw >= 1) {
      paypalDonateAmountLabel.textContent = String(Math.round(raw));
      paypalDonateBtn.href = buildPayPalDonateUrl(raw);
      coffeeTierGroup.querySelectorAll('.coffee-tier-btn').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.amount) === Math.round(raw));
      });
    }
  });

  setDonateAmount(10);

  // Live GitHub Star & Fork counts (graceful fallback if offline or rate-limited)
  fetch('https://api.github.com/repos/amilawjsr/musica', {
    headers: { Accept: 'application/vnd.github+json' },
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((repo) => {
      if (!repo) return;
      if (typeof repo.stargazers_count === 'number') {
        ghStarCount.textContent = String(repo.stargazers_count);
        modalStarCount.textContent = String(repo.stargazers_count);
      }
      if (typeof repo.forks_count === 'number') {
        ghForkCount.textContent = String(repo.forks_count);
        modalForkCount.textContent = String(repo.forks_count);
      }
    })
    .catch(() => {});
}

/* =========================================================================
   PURE WHITE (DEFAULT) / PITCH BLACK THEME TOGGLE & BESPOKE ICON HYDRATION
   ========================================================================= */
const THEME_KEY = 'musica_theme_v41';

function hydrateBespokeIcons() {
  document.querySelectorAll('.icon-slot[data-icon]').forEach((el) => {
    el.innerHTML = iconSvg(el.dataset.icon);
  });
}

function applyTheme(theme) {
  const resolved = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', resolved);
  themeToggleBtn.innerHTML = iconSvg(resolved === 'light' ? 'moon' : 'sun');
  themeToggleBtn.title = resolved === 'light' ? 'Switch to Pitch Black theme' : 'Switch to Pure White theme';
  try {
    localStorage.setItem(THEME_KEY, resolved);
  } catch (_) {}
}

function initThemeToggle() {
  let saved = 'light';
  try {
    saved = localStorage.getItem(THEME_KEY) || 'light';
  } catch (_) {}
  applyTheme(saved);
  themeToggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current === 'light' ? 'dark' : 'light');
  });
}

/* =========================================================================
   LIVE MIC VJ STAGE MODE, SHAREABLE PATCH URLS & VIRAL DROP DETECTOR
   ========================================================================= */
async function toggleLiveMicMode() {
  if (audio.isLiveMic) {
    audio.stopLiveMic();
    liveMicBtn.classList.remove('active-toggle');
    nowPlayingTitle.textContent = audio.hasTrack ? audio.trackName : 'No audio loaded';
    showToast('Live Microphone VJ Mode stopped', 2200);
    return;
  }
  try {
    await audio.startLiveMic();
    emptyHint.classList.add('hidden');
    liveMicBtn.classList.add('active-toggle');
    nowPlayingTitle.textContent = 'Live Microphone Input (VJ Mode)';
    showToast('Live Microphone VJ Mode active. Audio drives the Patch Canvas in real time', 3200);
  } catch (err) {
    showToast(err.message || 'Microphone permission denied or unavailable', 3600);
  }
}

async function shareCurrentPatch() {
  const encoded = patchGraph.serializeToHash();
  const url = `${window.location.origin}${window.location.pathname}?patch=${encoded}`;
  try {
    window.history.replaceState(null, '', `?patch=${encoded}`);
  } catch (_) {}
  try {
    await navigator.clipboard.writeText(url);
    showToast('Copied shareable Patch link to clipboard', 2800);
  } catch (_) {
    showToast('Shareable Patch URL updated in your address bar', 2800);
  }
}

function applyBestDropClip(seconds) {
  if (!audio.hasTrack) {
    showToast('Upload a song or play Demo first to detect the viral drop', 2600);
    return;
  }
  const drop = seconds === 30 ? audio.songProfile?.bestDrop30 : audio.songProfile?.bestDrop15;
  const start = drop ? drop.start : 0;
  const end = drop ? drop.end : Math.min(Math.floor(audio.duration || seconds), seconds);
  clipStart.value = String(start);
  clipEnd.value = String(end);
  document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
  (seconds === 30 ? bestDrop30Btn : bestDrop15Btn).classList.add('active');
  audio.seek(start);
  showToast(`Auto-selected peak ${seconds}s drop: ${formatTime(start)} to ${formatTime(end)}`, 3200);
}

liveMicBtn.addEventListener('click', toggleLiveMicMode);
bestDrop15Btn.addEventListener('click', () => applyBestDropClip(15));
bestDrop30Btn.addEventListener('click', () => applyBestDropClip(30));

patchUI.onShare = shareCurrentPatch;
patchUI.onLiveMic = toggleLiveMicMode;

// Boot
hydrateBespokeIcons();
initThemeToggle();
initCategories();
initPalettesAndFormats();
initEditorUI();
renderPresetGrid();
selectPreset(PRESETS[0]);
const sharedPatchParam = new URLSearchParams(window.location.search).get('patch');
if (sharedPatchParam && patchGraph.deserializeFromHash(sharedPatchParam)) {
  compilePatchGraph(false);
  showToast('Loaded shared Patch Canvas from link', 3000);
} else {
  patchGraph.smartAutoMap(null, PRESETS, PALETTES);
  compilePatchGraph(false);
}
setViewMode('patch');
resizeStage();
checkServerCapabilities();
initVisitorCounter(visitorCountValue, visitorCounterPill);
initCommunityAndSupport();
requestAnimationFrame(previewLoop);
