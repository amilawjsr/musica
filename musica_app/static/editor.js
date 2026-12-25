/**
 * MUSICA v3 — Canva-Grade Interactive Visual Editor & Audio-to-Visual Mapping Engine
 * - 14 audio-reactive minimal & surreal components (including 6 never-before-seen surreal elements)
 * - Meaningful Audio-to-Visual Mapping Matrix (map Sub-Bass/Kick, Bass, Vocals/Mid, Treble, Beat, Mood -> Scale, Spin, Flash, Glow)
 * - One-click Canva-style Starter Templates, Undo/Redo history, Layer Lock, Album Art upload
 * - TikTok / IG Reels / YT Shorts Safe-Zone Preview Guides
 */

export const COMPONENT_TYPES = [
  // Core Minimal Visualizers
  { type: 'radial_ring', name: 'Radial Ring', icon: '◎', group: 'core', defaultBox: { x: 0.5, y: 0.46, w: 0.48, h: 0.48 } },
  { type: 'bars', name: 'Spectrum Bars', icon: '▮', group: 'core', defaultBox: { x: 0.5, y: 0.72, w: 0.78, h: 0.2 } },
  { type: 'waveform', name: 'Wave Ribbon', icon: '〰', group: 'core', defaultBox: { x: 0.5, y: 0.5, w: 0.84, h: 0.18 } },
  { type: 'orb', name: 'Surreal Orb', icon: '◉', group: 'core', defaultBox: { x: 0.5, y: 0.44, w: 0.34, h: 0.34 } },
  { type: 'particles', name: 'Particle Field', icon: '✦', group: 'core', defaultBox: { x: 0.5, y: 0.5, w: 0.76, h: 0.55 } },
  // Never-Before-Seen Surreal Elements
  { type: 'vinyl_disc', name: 'Album Vinyl', icon: '💿', group: 'surreal', defaultBox: { x: 0.5, y: 0.42, w: 0.42, h: 0.42 } },
  { type: 'fluid_aura', name: 'Fluid Aura', icon: '◌', group: 'surreal', defaultBox: { x: 0.5, y: 0.46, w: 0.54, h: 0.54 } },
  { type: 'neural_mesh', name: 'Neural Mesh', icon: '⬡', group: 'surreal', defaultBox: { x: 0.5, y: 0.46, w: 0.58, h: 0.44 } },
  { type: 'prism_halo', name: 'Prism Halo', icon: '◇', group: 'surreal', defaultBox: { x: 0.5, y: 0.46, w: 0.46, h: 0.46 } },
  { type: 'shockwave_ring', name: 'Beat Pulse', icon: '⊙', group: 'surreal', defaultBox: { x: 0.5, y: 0.46, w: 0.56, h: 0.56 } },
  { type: 'kinetic_text', name: 'Kinetic Type', icon: 'K', group: 'surreal', defaultBox: { x: 0.5, y: 0.24, w: 0.74, h: 0.12 } },
  { type: 'chrome_ribbon', name: 'Chrome Ribbon', icon: '≈', group: 'surreal', defaultBox: { x: 0.5, y: 0.52, w: 0.86, h: 0.26 } },
  { type: 'orbital_constellation', name: 'Orbital Stars', icon: '✧', group: 'surreal', defaultBox: { x: 0.5, y: 0.46, w: 0.64, h: 0.52 } },
  // Typography & UI Elements
  { type: 'title_card', name: 'Track Title', icon: 'Aa', group: 'ui', defaultBox: { x: 0.5, y: 0.78, w: 0.74, h: 0.12 } },
  { type: 'progress_bar', name: 'Progress Bar', icon: '▬', group: 'ui', defaultBox: { x: 0.5, y: 0.86, w: 0.62, h: 0.045 } },
  { type: 'custom_text', name: 'Watermark', icon: 'T', group: 'ui', defaultBox: { x: 0.5, y: 0.12, w: 0.56, h: 0.07 } },
];

export const AUDIO_SOURCES = [
  { id: 'beat', label: 'Tempo / Beat' },
  { id: 'pitch', label: 'Pitch / Note' },
  { id: 'mid', label: 'Melody / Vocals' },
  { id: 'bass', label: 'Groove / Bass' },
  { id: 'energy', label: 'Dynamics / RMS' },
  { id: 'subBass', label: 'Sub-Bass / Kick' },
  { id: 'transient', label: 'Transients / Attack' },
  { id: 'high', label: 'Presence / Treble' },
  { id: 'centroid', label: 'Spectral Brilliance' },
  { id: 'spread', label: 'Harmonic Spread' },
];

export const AUDIO_TARGETS = [
  { id: 'scale', label: 'Scale Pulse' },
  { id: 'spin', label: 'Rotation Spin' },
  { id: 'flash', label: 'Opacity Flash' },
  { id: 'glow', label: 'Glow Surge' },
  { id: 'lift', label: 'Vertical Float' },
  { id: 'hue', label: 'Chromatic Shift' },
];

export const STARTER_TEMPLATES = [
  {
    id: 'tiktok-viral-drop',
    name: 'TikTok Viral Drop',
    badge: '9:16',
    presetId: 'cosmic-nebula',
    layers: [
      { type: 'fluid_aura', name: 'Fluid Aura', x: 0.5, y: 0.42, w: 0.56, h: 0.34, color: '#a78bfa', accent: '#22d3ee', band: 'subBass', mapTarget: 'scale', style: 'glow', intensity: 1.3 },
      { type: 'vinyl_disc', name: 'Album Vinyl', x: 0.5, y: 0.42, w: 0.36, h: 0.22, color: '#ffffff', accent: '#ec4899', band: 'bass', mapTarget: 'spin', style: 'flat', intensity: 1.1 },
      { type: 'shockwave_ring', name: 'Beat Pulse', x: 0.5, y: 0.42, w: 0.68, h: 0.4, color: '#22d3ee', accent: '#f472b6', band: 'beat', mapTarget: 'scale', style: 'glow', intensity: 1.4 },
      { type: 'title_card', name: 'Track Title', x: 0.5, y: 0.67, w: 0.76, h: 0.09, color: '#ffffff', accent: '#67e8f9', band: 'mid', mapTarget: 'scale', style: 'flat', intensity: 0.6 },
      { type: 'progress_bar', name: 'Progress Bar', x: 0.5, y: 0.74, w: 0.58, h: 0.035, color: '#a78bfa', accent: '#22d3ee', band: 'energy', mapTarget: 'glow', style: 'flat', intensity: 1.0 },
    ],
  },
  {
    id: 'lofi-vinyl-chill',
    name: 'Lo-Fi Vinyl Aesthetic',
    badge: '1:1',
    presetId: 'sakura-clouds',
    layers: [
      { type: 'vinyl_disc', name: 'Album Vinyl', x: 0.5, y: 0.43, w: 0.44, h: 0.44, color: '#fbcfe8', accent: '#c084fc', band: 'bass', mapTarget: 'spin', style: 'flat', intensity: 0.9 },
      { type: 'waveform', name: 'Wave Ribbon', x: 0.5, y: 0.73, w: 0.76, h: 0.12, color: '#f9a8d4', accent: '#c4b5fd', band: 'mid', mapTarget: 'scale', style: 'glow', intensity: 1.0 },
      { type: 'title_card', name: 'Track Title', x: 0.5, y: 0.85, w: 0.72, h: 0.1, color: '#ffffff', accent: '#f9a8d4', band: 'energy', mapTarget: 'flash', style: 'flat', intensity: 0.5 },
    ],
  },
  {
    id: 'club-prism-stage',
    name: 'Club Prism Stage',
    badge: '16:9',
    presetId: 'hyperwarp-portal',
    layers: [
      { type: 'neural_mesh', name: 'Neural Mesh', x: 0.5, y: 0.48, w: 0.68, h: 0.58, color: '#22d3ee', accent: '#a855f7', band: 'high', mapTarget: 'glow', style: 'glow', intensity: 1.3 },
      { type: 'prism_halo', name: 'Prism Halo', x: 0.5, y: 0.48, w: 0.42, h: 0.66, color: '#f472b6', accent: '#22d3ee', band: 'beat', mapTarget: 'spin', style: 'glow', intensity: 1.4 },
      { type: 'kinetic_text', name: 'Kinetic Type', x: 0.5, y: 0.48, w: 0.54, h: 0.14, color: '#ffffff', accent: '#22d3ee', band: 'subBass', mapTarget: 'scale', style: 'glow', intensity: 1.2, text: 'FEEL THE SOUND' },
    ],
  },
  {
    id: 'podcast-minimal',
    name: 'Minimal Podcast Wave',
    badge: '16:9',
    presetId: 'stardust-drift',
    layers: [
      { type: 'bars', name: 'Spectrum Bars', x: 0.5, y: 0.54, w: 0.72, h: 0.24, color: '#e2e8f0', accent: '#38bdf8', band: 'mid', mapTarget: 'scale', style: 'flat', intensity: 1.15 },
      { type: 'title_card', name: 'Track Title', x: 0.5, y: 0.26, w: 0.7, h: 0.14, color: '#ffffff', accent: '#94a3b8', band: 'mid', mapTarget: 'scale', style: 'flat', intensity: 0.4 },
      { type: 'progress_bar', name: 'Progress Bar', x: 0.5, y: 0.76, w: 0.6, h: 0.04, color: '#38bdf8', accent: '#a78bfa', band: 'energy', mapTarget: 'glow', style: 'flat', intensity: 0.8 },
    ],
  },
];

const STORAGE_KEY = 'musica_custom_presets_v1';

let nextId = 1;
function uid() {
  return `layer_${Date.now().toString(36)}_${nextId++}`;
}

function hexToRgba(hex, alpha) {
  const clean = (hex || '#ffffff').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

export class VisualEditor {
  constructor() {
    this.editMode = false;
    this.safeZone = 'none'; // none | tiktok | reels | shorts
    this.layers = [];
    this.selectedId = null;
    this.dragState = null;
    this.snapGuideX = false;
    this.snapGuideY = false;
    this.onChange = () => {};

    // Undo / Redo stacks
    this._undoStack = [];
    this._redoStack = [];

    // Shared album art image for vinyl_disc layers
    this.artworkImage = null;

    // Internal pools & animation phase
    this._particles = new Map();
    this._meshNodes = new Map();
    this._spinAngles = new Map();
    this._time = 0;
  }

  get selectedLayer() {
    return this.layers.find((l) => l.id === this.selectedId) || null;
  }

  get canUndo() {
    return this._undoStack.length > 0;
  }

  get canRedo() {
    return this._redoStack.length > 0;
  }

  _pushHistory() {
    this._undoStack.push(JSON.stringify(this.layers));
    if (this._undoStack.length > 40) this._undoStack.shift();
    this._redoStack.length = 0;
  }

  undo() {
    if (!this.canUndo) return false;
    this._redoStack.push(JSON.stringify(this.layers));
    this.layers = JSON.parse(this._undoStack.pop());
    if (!this.layers.some((l) => l.id === this.selectedId)) {
      this.selectedId = this.layers[0]?.id || null;
    }
    this.onChange();
    return true;
  }

  redo() {
    if (!this.canRedo) return false;
    this._undoStack.push(JSON.stringify(this.layers));
    this.layers = JSON.parse(this._redoStack.pop());
    if (!this.layers.some((l) => l.id === this.selectedId)) {
      this.selectedId = this.layers[0]?.id || null;
    }
    this.onChange();
    return true;
  }

  setArtworkFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        this.artworkImage = img;
        this.onChange();
        resolve(img);
      };
      img.onerror = () => reject(new Error('Could not load artwork image.'));
      img.src = url;
    });
  }

  addLayer(type, overrides = {}, recordHistory = true) {
    if (recordHistory) this._pushHistory();
    const spec = COMPONENT_TYPES.find((c) => c.type === type) || COMPONENT_TYPES[0];
    const layer = {
      id: uid(),
      type: spec.type,
      name: overrides.name || spec.name,
      visible: true,
      locked: false,
      x: spec.defaultBox.x,
      y: spec.defaultBox.y,
      w: spec.defaultBox.w,
      h: spec.defaultBox.h,
      opacity: 0.95,
      color: '#a78bfa',
      accent: '#22d3ee',
      band: 'bass',        // subBass | bass | mid | high | beat | energy
      mapTarget: 'scale',  // scale | spin | flash | glow
      intensity: 1.0,
      style: 'flat',       // flat | glow
      text: spec.type === 'custom_text' ? '@musica' : spec.type === 'kinetic_text' ? 'FEEL THE BEAT' : '',
      barsCount: 40,
      ...overrides,
    };
    this.layers.push(layer);
    this.selectedId = layer.id;
    this.onChange();
    return layer;
  }

  applyStarterTemplate(template) {
    if (!template) return;
    this.setLayers(template.layers || []);
  }

  setLayers(layerSpecs) {
    if (!Array.isArray(layerSpecs)) return;
    this._pushHistory();
    this.layers = [];
    this._particles.clear();
    this._meshNodes.clear();
    for (const item of layerSpecs) {
      this.addLayer(item.type, item, false);
    }
    this.selectedId = this.layers[0]?.id || null;
    this.onChange();
  }

  removeLayer(id) {
    const idx = this.layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    this._pushHistory();
    this.layers.splice(idx, 1);
    this._particles.delete(id);
    this._meshNodes.delete(id);
    if (this.selectedId === id) {
      this.selectedId = this.layers[Math.max(0, idx - 1)]?.id || null;
    }
    this.onChange();
  }

  duplicateLayer(id) {
    const src = this.layers.find((l) => l.id === id);
    if (!src) return null;
    this._pushHistory();
    const copy = {
      ...src,
      id: uid(),
      locked: false,
      name: `${src.name} Copy`,
      x: Math.min(0.92, src.x + 0.04),
      y: Math.min(0.92, src.y + 0.04),
    };
    this.layers.push(copy);
    this.selectedId = copy.id;
    this.onChange();
    return copy;
  }

  moveLayerOrder(id, dir) {
    const idx = this.layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const target = idx + dir;
    if (target < 0 || target >= this.layers.length) return;
    this._pushHistory();
    const [item] = this.layers.splice(idx, 1);
    this.layers.splice(target, 0, item);
    this.onChange();
  }

  updateLayer(id, patch, recordHistory = false) {
    const layer = this.layers.find((l) => l.id === id);
    if (!layer) return;
    if (recordHistory) this._pushHistory();
    Object.assign(layer, patch);
    this.onChange();
  }

  clearLayers() {
    if (this.layers.length === 0) return;
    this._pushHistory();
    this.layers = [];
    this.selectedId = null;
    this._particles.clear();
    this._meshNodes.clear();
    this.onChange();
  }

  loadLayers(serializedLayers) {
    this.layers = (serializedLayers || []).map((l) => ({
      locked: false,
      mapTarget: 'scale',
      ...l,
      id: l.id || uid(),
    }));
    this.selectedId = this.layers[0]?.id || null;
    this._particles.clear();
    this._meshNodes.clear();
    this.onChange();
  }

  serializeLayers() {
    return this.layers.map((l) => ({ ...l }));
  }

  static loadCustomPresets() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  static saveCustomPreset(preset) {
    const list = VisualEditor.loadCustomPresets();
    const idx = list.findIndex((p) => p.id === preset.id);
    if (idx >= 0) list[idx] = preset;
    else list.unshift(preset);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return list;
  }

  /* =========================================================================
     POINTER INTERACTION (DRAG & 4-CORNER RESIZE ON CANVAS)
     ========================================================================= */
  attachCanvas(canvas) {
    const getNorm = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
        ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
        rect,
      };
    };

    const hitTestHandle = (layer, nx, ny, rect) => {
      if (layer.locked) return null;
      const hx = 12 / rect.width;
      const hy = 12 / rect.height;
      const left = layer.x - layer.w / 2;
      const right = layer.x + layer.w / 2;
      const top = layer.y - layer.h / 2;
      const bottom = layer.y + layer.h / 2;

      if (Math.abs(nx - left) <= hx && Math.abs(ny - top) <= hy) return 'nw';
      if (Math.abs(nx - right) <= hx && Math.abs(ny - top) <= hy) return 'ne';
      if (Math.abs(nx - left) <= hx && Math.abs(ny - bottom) <= hy) return 'sw';
      if (Math.abs(nx - right) <= hx && Math.abs(ny - bottom) <= hy) return 'se';
      return null;
    };

    const hitTestBody = (layer, nx, ny) =>
      nx >= layer.x - layer.w / 2 &&
      nx <= layer.x + layer.w / 2 &&
      ny >= layer.y - layer.h / 2 &&
      ny <= layer.y + layer.h / 2;

    canvas.addEventListener('pointerdown', (e) => {
      if (!this.editMode) return;
      const { nx, ny, rect } = getNorm(e);

      const sel = this.selectedLayer;
      if (sel && sel.visible && !sel.locked) {
        const handle = hitTestHandle(sel, nx, ny, rect);
        if (handle) {
          this._pushHistory();
          canvas.setPointerCapture(e.pointerId);
          this.dragState = {
            mode: 'resize',
            handle,
            layerId: sel.id,
            startNx: nx,
            startNy: ny,
            orig: { x: sel.x, y: sel.y, w: sel.w, h: sel.h },
          };
          return;
        }
      }

      for (let i = this.layers.length - 1; i >= 0; i--) {
        const layer = this.layers[i];
        if (!layer.visible) continue;
        if (hitTestBody(layer, nx, ny)) {
          this.selectedId = layer.id;
          if (!layer.locked) {
            this._pushHistory();
            canvas.setPointerCapture(e.pointerId);
            this.dragState = {
              mode: 'move',
              layerId: layer.id,
              startNx: nx,
              startNy: ny,
              orig: { x: layer.x, y: layer.y, w: layer.w, h: layer.h },
            };
          }
          this.onChange();
          return;
        }
      }

      this.selectedId = null;
      this.onChange();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!this.editMode) {
        canvas.style.cursor = 'default';
        return;
      }
      const { nx, ny, rect } = getNorm(e);

      if (!this.dragState) {
        const sel = this.selectedLayer;
        if (sel && sel.visible && !sel.locked) {
          const h = hitTestHandle(sel, nx, ny, rect);
          if (h === 'nw' || h === 'se') { canvas.style.cursor = 'nwse-resize'; return; }
          if (h === 'ne' || h === 'sw') { canvas.style.cursor = 'nesw-resize'; return; }
        }
        for (let i = this.layers.length - 1; i >= 0; i--) {
          if (this.layers[i].visible && hitTestBody(this.layers[i], nx, ny)) {
            canvas.style.cursor = this.layers[i].locked ? 'not-allowed' : 'grab';
            return;
          }
        }
        canvas.style.cursor = 'default';
        return;
      }

      const layer = this.layers.find((l) => l.id === this.dragState.layerId);
      if (!layer) return;

      const dx = nx - this.dragState.startNx;
      const dy = ny - this.dragState.startNy;

      if (this.dragState.mode === 'move') {
        canvas.style.cursor = 'grabbing';
        let newX = Math.max(0.04, Math.min(0.96, this.dragState.orig.x + dx));
        let newY = Math.max(0.04, Math.min(0.96, this.dragState.orig.y + dy));
        this.snapGuideX = Math.abs(newX - 0.5) < 0.016;
        this.snapGuideY = Math.abs(newY - 0.5) < 0.016;
        if (this.snapGuideX) newX = 0.5;
        if (this.snapGuideY) newY = 0.5;
        layer.x = newX;
        layer.y = newY;
      } else if (this.dragState.mode === 'resize') {
        const { handle, orig } = this.dragState;
        const signX = handle.includes('e') ? 1 : -1;
        const signY = handle.includes('s') ? 1 : -1;
        layer.w = Math.max(0.08, Math.min(1.0, orig.w + dx * signX * 2));
        layer.h = Math.max(0.04, Math.min(1.0, orig.h + dy * signY * 2));
      }
    });

    const endDrag = () => {
      if (this.dragState) {
        this.dragState = null;
        this.snapGuideX = false;
        this.snapGuideY = false;
        this.onChange();
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  /* =========================================================================
     RENDER ALL LAYERS + AUDIO-TO-VISUAL MAPPING + SAFE ZONES
     ========================================================================= */
  render(ctx, width, height, audio, dt, trackMeta = {}, showGuides = false) {
    this._time += Math.min(0.05, Math.max(0.001, dt || 0.016));

    for (const layer of this.layers) {
      if (!layer.visible) continue;
      const cx = layer.x * width;
      const cy = layer.y * height;
      const bw = layer.w * width;
      const bh = layer.h * height;
      // Support multi-connection Patch Canvas bindings OR classic single band/mapTarget
      const bindings = Array.isArray(layer.bindings) && layer.bindings.length
        ? layer.bindings
        : [{ source: layer.band || 'energy', target: layer.mapTarget || 'scale', weight: 1.0 }];

      let scaleBoost = 0;
      let spinBoost = 0;
      let flashVal = null;
      let glowBoost = 0;
      let liftOffset = 0;
      let hueDeg = 0;
      let primaryBandVal = 0;

      for (const b of bindings) {
        const raw = audio[b.source] ?? audio.energy ?? 0;
        const val = Math.min(1.8, raw * (layer.intensity ?? 1.0) * (b.weight ?? 1.0));
        if (val > primaryBandVal) primaryBandVal = val;
        if (b.target === 'scale') scaleBoost += val * 0.14;
        else if (b.target === 'spin') spinBoost += 0.45 + val * 2.2;
        else if (b.target === 'flash') flashVal = Math.max(flashVal ?? 0, val);
        else if (b.target === 'glow') glowBoost += val;
        else if (b.target === 'lift') liftOffset -= val * height * 0.045;
        else if (b.target === 'hue') hueDeg += val * 85;
      }

      const bandVal = primaryBandVal;
      const dynScale = 1 + Math.min(0.45, scaleBoost);
      const dynAlpha = flashVal !== null
        ? Math.max(0.25, Math.min(1, layer.opacity * (0.55 + flashVal * 0.55)))
        : layer.opacity;
      const spinRate = spinBoost > 0 ? spinBoost : (layer.type === 'vinyl_disc' ? 0.55 : 0);
      const prevAngle = this._spinAngles.get(layer.id) || 0;
      const angle = prevAngle + spinRate * (dt || 0.016);
      this._spinAngles.set(layer.id, angle);

      ctx.save();
      ctx.globalAlpha = dynAlpha;
      if (hueDeg > 2) {
        ctx.filter = `hue-rotate(${Math.round(hueDeg)}deg)`;
      }
      ctx.translate(cx, cy + liftOffset);
      if (spinBoost > 0 || layer.type === 'vinyl_disc' || layer.type === 'prism_halo') {
        ctx.rotate(angle);
      }
      ctx.scale(dynScale, dynScale);
      ctx.translate(-cx, -cy);

      if (layer.style === 'glow' || glowBoost > 0) {
        ctx.shadowColor = layer.color;
        ctx.shadowBlur = Math.min(width, height) * (glowBoost > 0 ? 0.018 + Math.min(1.8, glowBoost) * 0.032 : 0.024);
      }

      switch (layer.type) {
        case 'radial_ring': this._drawRadialRing(ctx, cx, cy, bw, bh, audio, layer, bandVal); break;
        case 'bars': this._drawBars(ctx, cx, cy, bw, bh, audio, layer); break;
        case 'waveform': this._drawWaveform(ctx, cx, cy, bw, bh, audio, layer); break;
        case 'orb': this._drawOrb(ctx, cx, cy, bw, bh, audio, layer, bandVal); break;
        case 'particles': this._drawParticles(ctx, cx, cy, bw, bh, audio, layer, dt || 0.016, bandVal); break;
        case 'vinyl_disc': this._drawVinylDisc(ctx, cx, cy, bw, bh, layer, bandVal); break;
        case 'fluid_aura': this._drawFluidAura(ctx, cx, cy, bw, bh, audio, layer, bandVal); break;
        case 'neural_mesh': this._drawNeuralMesh(ctx, cx, cy, bw, bh, audio, layer, dt || 0.016, bandVal); break;
        case 'prism_halo': this._drawPrismHalo(ctx, cx, cy, bw, bh, layer, bandVal); break;
        case 'shockwave_ring': this._drawShockwaveRing(ctx, cx, cy, bw, bh, audio, layer, bandVal); break;
        case 'kinetic_text': this._drawKineticText(ctx, cx, cy, bw, bh, layer, bandVal); break;
        case 'chrome_ribbon': this._drawChromeRibbon(ctx, cx, cy, bw, bh, audio, layer, bandVal); break;
        case 'orbital_constellation': this._drawOrbitalConstellation(ctx, cx, cy, bw, bh, audio, layer, bandVal); break;
        case 'title_card': this._drawTitleCard(ctx, cx, cy, bw, bh, layer, trackMeta); break;
        case 'progress_bar': this._drawProgressBar(ctx, cx, cy, bw, bh, layer, trackMeta); break;
        case 'custom_text': this._drawCustomText(ctx, cx, cy, bw, bh, layer, bandVal); break;
      }
      ctx.restore();
    }

    if (showGuides) {
      if (this.safeZone && this.safeZone !== 'none') {
        this._drawSafeZoneOverlay(ctx, width, height);
      }
      if (this.editMode) {
        this._drawEditorGuides(ctx, width, height);
      }
    }
  }

  _drawChromeRibbon(ctx, cx, cy, bw, bh, audio, layer, bandVal) {
    const strands = 5;
    const steps = 64;
    const left = cx - bw / 2;
    const t = this._time;
    const freq = audio.freq || [];
    const amp = bh * (0.24 + Math.min(0.45, bandVal * 0.28));

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let s = 0; s < strands; s++) {
      const ratio = s / (strands - 1);
      const grad = ctx.createLinearGradient(left, cy, left + bw, cy);
      grad.addColorStop(0, hexToRgba(layer.color, 0.25 + ratio * 0.6));
      grad.addColorStop(0.5, hexToRgba('#ffffff', 0.45 + (1 - Math.abs(ratio - 0.5) * 2) * 0.45));
      grad.addColorStop(1, hexToRgba(layer.accent, 0.25 + (1 - ratio) * 0.6));
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1.5, (1.2 + (1 - Math.abs(ratio - 0.5) * 2) * 2.4) * (1 + bandVal * 0.25));

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = left + u * bw;
        const fBin = freq.length ? freq[Math.floor(u * Math.min(90, freq.length - 1))] / 255 : 0.2;
        const env = Math.sin(u * Math.PI);
        const yOff =
          Math.sin(u * Math.PI * (2.5 + s * 0.45) + t * (1.8 + s * 0.25)) * amp * env * (0.65 + fBin * 0.9) +
          Math.cos(u * Math.PI * 5 - t * 1.3 + s) * (bh * 0.08) * env;
        const y = cy + yOff + (ratio - 0.5) * bh * 0.14;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  _drawOrbitalConstellation(ctx, cx, cy, bw, bh, audio, layer, bandVal) {
    const rx = bw * 0.44;
    const ry = bh * 0.36;
    const count = 18;
    const t = this._time;
    const pitchShift = (audio.pitch || 0.45) * Math.PI;
    const pts = [];

    for (let i = 0; i < count; i++) {
      const ring = (i % 3) + 1;
      const speed = (0.35 + ring * 0.22) * (i % 2 === 0 ? 1 : -1);
      const a = (i / count) * Math.PI * 2 + t * speed + pitchShift * 0.4;
      const tilt = (ring - 2) * 0.42;
      const px = Math.cos(a) * rx * (0.48 + ring * 0.18);
      const py = Math.sin(a) * ry * (0.35 + ring * 0.2);
      const x = cx + px * Math.cos(tilt) - py * Math.sin(tilt);
      const y = cy + px * Math.sin(tilt) + py * Math.cos(tilt);
      const depth = 0.55 + 0.45 * Math.sin(a);
      pts.push({ x, y, depth, r: (2.2 + depth * 3.4) * (1 + bandVal * 0.35) });
    }

    // Subtle orbital guide ellipses
    ctx.strokeStyle = hexToRgba(layer.color, 0.18 + Math.min(0.25, bandVal * 0.18));
    ctx.lineWidth = 1.1;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * (0.48 + r * 0.18), ry * (0.35 + r * 0.2), (r - 2) * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Dynamic constellation threads between nearby stars
    const maxDist = Math.min(bw, bh) * 0.34;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        const d = Math.hypot(dx, dy);
        if (d < maxDist) {
          const alpha = (1 - d / maxDist) * (0.28 + Math.min(0.45, bandVal * 0.32));
          ctx.strokeStyle = hexToRgba(layer.accent, alpha);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }

    // Luminous orbital stars
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      ctx.fillStyle = i % 2 === 0 ? layer.color : layer.accent;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawRadialRing(ctx, cx, cy, bw, bh, audio, layer, bandVal) {
    const rBase = Math.min(bw, bh) * 0.34 * (1 + bandVal * 0.1);
    const bars = Math.max(16, Math.min(96, layer.barsCount || 48));
    const freq = audio.freq;
    const fLen = freq.length;
    const maxSpike = Math.min(bw, bh) * 0.2 * layer.intensity;

    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, (Math.min(bw, bh) / bars) * 1.15);
    for (let i = 0; i < bars; i++) {
      const a = (i / bars) * Math.PI * 2 - Math.PI / 2;
      const fVal = freq[Math.floor((i / bars) * Math.min(140, fLen)) % fLen] / 255;
      const len = 4 + fVal * maxSpike;
      ctx.strokeStyle = i % 2 === 0 ? layer.color : layer.accent;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rBase, cy + Math.sin(a) * rBase);
      ctx.lineTo(cx + Math.cos(a) * (rBase + len), cy + Math.sin(a) * (rBase + len));
      ctx.stroke();
    }
  }

  _drawBars(ctx, cx, cy, bw, bh, audio, layer) {
    const count = Math.max(12, Math.min(80, layer.barsCount || 36));
    const gap = bw * 0.008;
    const barW = Math.max(2, (bw - gap * (count - 1)) / count);
    const left = cx - bw / 2;
    const freq = audio.freq;
    const fLen = freq.length;

    const grad = ctx.createLinearGradient(left, cy, left + bw, cy);
    grad.addColorStop(0, layer.color);
    grad.addColorStop(1, layer.accent);
    ctx.fillStyle = grad;

    for (let i = 0; i < count; i++) {
      const mirrorIdx = Math.abs((i / (count - 1)) * 2 - 1);
      const fVal = (freq[Math.floor(mirrorIdx * 110) % fLen] / 255) * layer.intensity;
      const h = Math.max(4, Math.min(bh, fVal * bh * 1.15));
      ctx.beginPath();
      ctx.roundRect(left + i * (barW + gap), cy - h / 2, barW, h, barW / 2);
      ctx.fill();
    }
  }

  _drawWaveform(ctx, cx, cy, bw, bh, audio, layer) {
    const left = cx - bw / 2;
    const tData = audio.time;
    const tLen = tData.length;
    const grad = ctx.createLinearGradient(left, cy, left + bw, cy);
    grad.addColorStop(0, layer.color);
    grad.addColorStop(0.5, '#ffffff');
    grad.addColorStop(1, layer.accent);
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(2, bh * 0.032);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < tLen; i += 2) {
      const x = left + (i / (tLen - 1)) * bw;
      const y = cy + ((tData[i] - 128) / 128) * layer.intensity * (bh * 0.55);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  _drawOrb(ctx, cx, cy, bw, bh, audio, layer, bandVal) {
    const r = Math.min(bw, bh) * 0.36 * (0.94 + bandVal * 0.16);
    const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.05, cx, cy, r * 1.4);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.32, layer.color);
    grad.addColorStop(0.75, hexToRgba(layer.accent, 0.4));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawParticles(ctx, cx, cy, bw, bh, audio, layer, dt, bandVal) {
    let pool = this._particles.get(layer.id);
    if (!pool) {
      pool = Array.from({ length: 70 }, () => ({
        rx: Math.random() - 0.5,
        ry: Math.random() - 0.5,
        vy: -0.08 - Math.random() * 0.16,
        vx: (Math.random() - 0.5) * 0.06,
        size: 1.5 + Math.random() * 3.5,
        alt: Math.random() > 0.5,
      }));
      this._particles.set(layer.id, pool);
    }
    const speedMult = 0.6 + bandVal * 1.8;
    for (const p of pool) {
      p.ry += p.vy * dt * speedMult;
      p.rx += p.vx * dt * speedMult;
      if (p.ry < -0.5) { p.ry = 0.5; p.rx = Math.random() - 0.5; }
      if (p.rx < -0.5) p.rx = 0.5;
      if (p.rx > 0.5) p.rx = -0.5;
      ctx.fillStyle = p.alt ? layer.accent : layer.color;
      ctx.beginPath();
      ctx.arc(cx + p.rx * bw, cy + p.ry * bh, Math.max(1, p.size * (0.7 + bandVal * 0.6)), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---- 6 NEVER-BEFORE-SEEN SURREAL COMPONENTS ---- */
  _drawVinylDisc(ctx, cx, cy, bw, bh, layer, bandVal) {
    const r = Math.min(bw, bh) * 0.46;
    // Outer vinyl record body
    ctx.fillStyle = '#0c0c10';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle concentric vinyl grooves
    for (let g = 0.48; g < 0.96; g += 0.07) {
      ctx.strokeStyle = hexToRgba('#ffffff', 0.07);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r * g, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Glowing outer rim
    ctx.strokeStyle = hexToRgba(layer.accent, 0.55 + bandVal * 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Center label or uploaded Album Artwork
    const artR = r * 0.48;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, artR, 0, Math.PI * 2);
    ctx.clip();
    if (this.artworkImage) {
      ctx.drawImage(this.artworkImage, cx - artR, cy - artR, artR * 2, artR * 2);
    } else {
      const grad = ctx.createLinearGradient(cx - artR, cy - artR, cx + artR, cy + artR);
      grad.addColorStop(0, layer.color);
      grad.addColorStop(1, layer.accent);
      ctx.fillStyle = grad;
      ctx.fillRect(cx - artR, cy - artR, artR * 2, artR * 2);
    }
    ctx.restore();

    // Spindle center dot
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawFluidAura(ctx, cx, cy, bw, bh, audio, layer, bandVal) {
    const baseR = Math.min(bw, bh) * 0.36;
    const pts = 72;
    for (let ring = 0; ring < 2; ring++) {
      ctx.beginPath();
      for (let i = 0; i <= pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const fVal = audio.freq[(i * 2 + ring * 20) % audio.freq.length] / 255;
        const morph =
          Math.sin(a * 3 + this._time * 1.8 + ring) * baseR * 0.1 +
          Math.cos(a * 5 - this._time * 2.2) * baseR * 0.06 +
          fVal * baseR * 0.24 * layer.intensity;
        const rr = baseR * (1 + ring * 0.16) + morph;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = ring === 0 ? layer.color : hexToRgba(layer.accent, 0.65);
      ctx.lineWidth = (ring === 0 ? 3 : 1.8) + bandVal * 1.6;
      ctx.stroke();
    }
  }

  _drawNeuralMesh(ctx, cx, cy, bw, bh, audio, layer, dt, bandVal) {
    let nodes = this._meshNodes.get(layer.id);
    if (!nodes) {
      nodes = Array.from({ length: 18 }, (_, i) => ({
        rx: (Math.random() - 0.5) * 0.86,
        ry: (Math.random() - 0.5) * 0.86,
        vx: (Math.random() - 0.5) * 0.14,
        vy: (Math.random() - 0.5) * 0.14,
        alt: i % 2 === 0,
      }));
      this._meshNodes.set(layer.id, nodes);
    }
    const spd = 0.5 + bandVal * 1.2;
    for (const n of nodes) {
      n.rx += n.vx * dt * spd;
      n.ry += n.vy * dt * spd;
      if (Math.abs(n.rx) > 0.46) n.vx *= -1;
      if (Math.abs(n.ry) > 0.46) n.vy *= -1;
    }

    const maxD = Math.min(bw, bh) * 0.42;
    for (let i = 0; i < nodes.length; i++) {
      const ax = cx + nodes[i].rx * bw;
      const ay = cy + nodes[i].ry * bh;
      for (let j = i + 1; j < nodes.length; j++) {
        const bx = cx + nodes[j].rx * bw;
        const by = cy + nodes[j].ry * bh;
        const d = Math.hypot(ax - bx, ay - by);
        if (d < maxD) {
          ctx.strokeStyle = hexToRgba(layer.color, (1 - d / maxD) * (0.45 + bandVal * 0.4));
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }
      ctx.fillStyle = nodes[i].alt ? layer.color : layer.accent;
      ctx.beginPath();
      ctx.arc(ax, ay, 2.6 + bandVal * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawPrismHalo(ctx, cx, cy, bw, bh, layer, bandVal) {
    const r = Math.min(bw, bh) * 0.42;
    for (let k = 0; k < 3; k++) {
      const sides = k === 0 ? 4 : k === 1 ? 6 : 3;
      const rr = r * (0.62 + k * 0.18) * (1 + bandVal * 0.08);
      ctx.beginPath();
      for (let v = 0; v <= sides; v++) {
        const a = (v / sides) * Math.PI * 2 + k * 0.5;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (v === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = k % 2 === 0 ? layer.color : layer.accent;
      ctx.lineWidth = 1.8 + bandVal * 1.4;
      ctx.stroke();
    }
  }

  _drawShockwaveRing(ctx, cx, cy, bw, bh, audio, layer, bandVal) {
    const maxR = Math.min(bw, bh) * 0.48;
    for (let i = 0; i < 3; i++) {
      const phase = ((this._time * (0.65 + bandVal * 0.4) + i / 3) % 1);
      const r = maxR * (0.2 + phase * 0.8);
      ctx.strokeStyle = hexToRgba(i % 2 === 0 ? layer.color : layer.accent, (1 - phase) * (0.55 + bandVal * 0.45));
      ctx.lineWidth = Math.max(1, (3.2 - phase * 2.2) * (0.8 + bandVal * 0.6));
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  _drawKineticText(ctx, cx, cy, bw, bh, layer, bandVal) {
    const text = (layer.text || 'FEEL THE BEAT').toUpperCase();
    const size = Math.max(14, Math.round(bh * 0.52));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${size}px "Inter", -apple-system, sans-serif`;

    // Chromatic offset echo on heavy beats
    if (bandVal > 0.55) {
      const shift = Math.min(12, bandVal * 5);
      ctx.fillStyle = hexToRgba(layer.accent, 0.5);
      ctx.fillText(text, cx + shift, cy, bw);
      ctx.fillStyle = hexToRgba(layer.color, 0.5);
      ctx.fillText(text, cx - shift, cy, bw);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, cx, cy, bw);
  }

  _drawTitleCard(ctx, cx, cy, bw, bh, layer, trackMeta) {
    const title = layer.text || trackMeta.title || 'Track Title';
    const artist = trackMeta.artist || 'ARTIST';
    const titleSize = Math.max(12, Math.round(bh * 0.42));
    const artistSize = Math.max(10, Math.round(bh * 0.24));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${titleSize}px "Inter", -apple-system, sans-serif`;
    ctx.fillStyle = layer.color === '#a78bfa' ? '#ffffff' : layer.color;
    ctx.fillText(title, cx, cy - bh * 0.14, bw);
    ctx.font = `500 ${artistSize}px "Inter", -apple-system, sans-serif`;
    ctx.fillStyle = hexToRgba(layer.accent, 0.85);
    ctx.fillText(artist.toUpperCase(), cx, cy + bh * 0.24, bw);
  }

  _drawProgressBar(ctx, cx, cy, bw, bh, layer, trackMeta) {
    const barH = Math.max(3, Math.min(10, bh * 0.28));
    const left = cx - bw / 2;
    const prog = trackMeta.duration > 0 ? Math.max(0, Math.min(1, trackMeta.currentTime / trackMeta.duration)) : 0.35;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(left, cy - barH / 2, bw, barH, barH / 2);
    ctx.fill();
    const grad = ctx.createLinearGradient(left, cy, left + bw, cy);
    grad.addColorStop(0, layer.color);
    grad.addColorStop(1, layer.accent);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(left, cy - barH / 2, Math.max(barH, bw * prog), barH, barH / 2);
    ctx.fill();
  }

  _drawCustomText(ctx, cx, cy, bw, bh, layer) {
    const text = layer.text || '@musica';
    const size = Math.max(12, Math.round(bh * 0.55));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${size}px "Inter", -apple-system, sans-serif`;
    ctx.fillStyle = layer.color;
    ctx.fillText(text, cx, cy, bw);
  }

  /* =========================================================================
     SOCIAL PLATFORM SAFE-ZONE OVERLAYS (TIKTOK / IG REELS / YT SHORTS)
     ========================================================================= */
  _drawSafeZoneOverlay(ctx, w, h) {
    ctx.save();
    ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);

    const topH = h * 0.11;
    const botH = this.safeZone === 'tiktok' ? h * 0.22 : h * 0.2;
    const rightW = w * 0.16;

    // Top unsafe bar (status / search)
    ctx.fillRect(0, 0, w, topH);
    // Bottom unsafe bar (caption / audio / nav)
    ctx.fillRect(0, h - botH, w, botH);
    // Right unsafe column (like / comment / share buttons)
    ctx.fillRect(w - rightW, h * 0.42, rightW, h - botH - h * 0.42);

    // Inner safe box outline
    ctx.strokeRect(w * 0.04, topH, w - rightW - w * 0.06, h - topH - botH);

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `600 ${Math.max(11, Math.round(w * 0.028))}px "Inter", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`${this.safeZone.toUpperCase()} SAFE ZONE (NOT EXPORTED)`, w * 0.06, topH + 18);
    ctx.restore();
  }

  _drawEditorGuides(ctx, width, height) {
    ctx.save();
    if (this.snapGuideX) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(width * 0.5, 0);
      ctx.lineTo(width * 0.5, height);
      ctx.stroke();
    }
    if (this.snapGuideY) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, height * 0.5);
      ctx.lineTo(width, height * 0.5);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    const sel = this.selectedLayer;
    if (sel && sel.visible) {
      const left = (sel.x - sel.w / 2) * width;
      const top = (sel.y - sel.h / 2) * height;
      const bw = sel.w * width;
      const bh = sel.h * height;

      ctx.strokeStyle = sel.locked ? '#f59e0b' : '#22d3ee';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left, top, bw, bh);

      if (!sel.locked) {
        const hSize = 9;
        for (const [hx, hy] of [[left, top], [left + bw, top], [left, top + bh], [left + bw, top + bh]]) {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#09090b';
          ctx.lineWidth = 1.5;
          ctx.fillRect(hx - hSize / 2, hy - hSize / 2, hSize, hSize);
          ctx.strokeRect(hx - hSize / 2, hy - hSize / 2, hSize, hSize);
        }
      }
    }
    ctx.restore();
  }
}
