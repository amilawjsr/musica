/**
 * MUSICA v2.1 — Interactive Visual Editor & Layer Compositor
 * Drag, resize, layer, and style audio-reactive visual components directly on the canvas.
 * Uses normalized (0..1) coordinates so designs adapt cleanly across 9:16, 16:9, 1:1, 4:5, and 21:9.
 */

export const COMPONENT_TYPES = [
  { type: 'radial_ring', name: 'Radial Ring', icon: '◎', defaultBox: { x: 0.5, y: 0.48, w: 0.46, h: 0.46 } },
  { type: 'bars', name: 'Spectrum Bars', icon: '▮', defaultBox: { x: 0.5, y: 0.72, w: 0.78, h: 0.22 } },
  { type: 'waveform', name: 'Wave Ribbon', icon: '〰', defaultBox: { x: 0.5, y: 0.5, w: 0.84, h: 0.2 } },
  { type: 'orb', name: 'Surreal Orb', icon: '◉', defaultBox: { x: 0.5, y: 0.45, w: 0.34, h: 0.34 } },
  { type: 'particles', name: 'Particle Field', icon: '✦', defaultBox: { x: 0.5, y: 0.5, w: 0.75, h: 0.55 } },
  { type: 'title_card', name: 'Track Title', icon: 'Aa', defaultBox: { x: 0.5, y: 0.84, w: 0.76, h: 0.12 } },
  { type: 'progress_bar', name: 'Progress Bar', icon: '▬', defaultBox: { x: 0.5, y: 0.92, w: 0.62, h: 0.05 } },
  { type: 'custom_text', name: 'Custom Text', icon: 'T', defaultBox: { x: 0.5, y: 0.14, w: 0.56, h: 0.08 } },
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
    this.layers = [];
    this.selectedId = null;
    this.dragState = null;
    this.snapGuideX = false;
    this.snapGuideY = false;
    this.onChange = () => {};

    // Per-layer lightweight particle pool
    this._particles = new Map();
  }

  get selectedLayer() {
    return this.layers.find((l) => l.id === this.selectedId) || null;
  }

  addLayer(type, overrides = {}) {
    const spec = COMPONENT_TYPES.find((c) => c.type === type) || COMPONENT_TYPES[0];
    const layer = {
      id: uid(),
      type: spec.type,
      name: overrides.name || spec.name,
      visible: true,
      x: spec.defaultBox.x,
      y: spec.defaultBox.y,
      w: spec.defaultBox.w,
      h: spec.defaultBox.h,
      opacity: 0.95,
      color: '#a78bfa',
      accent: '#22d3ee',
      band: 'bass', // bass | mid | high | energy
      intensity: 1.0,
      style: 'flat', // flat | glow
      text: spec.type === 'custom_text' ? '@yourhandle' : '',
      barsCount: 40,
      ...overrides,
    };
    this.layers.push(layer);
    this.selectedId = layer.id;
    this.onChange();
    return layer;
  }

  removeLayer(id) {
    const idx = this.layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    this.layers.splice(idx, 1);
    this._particles.delete(id);
    if (this.selectedId === id) {
      this.selectedId = this.layers[Math.max(0, idx - 1)]?.id || null;
    }
    this.onChange();
  }

  duplicateLayer(id) {
    const src = this.layers.find((l) => l.id === id);
    if (!src) return null;
    const copy = {
      ...src,
      id: uid(),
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
    const [item] = this.layers.splice(idx, 1);
    this.layers.splice(target, 0, item);
    this.onChange();
  }

  updateLayer(id, patch) {
    const layer = this.layers.find((l) => l.id === id);
    if (!layer) return;
    Object.assign(layer, patch);
    this.onChange();
  }

  clearLayers() {
    this.layers = [];
    this.selectedId = null;
    this._particles.clear();
    this.onChange();
  }

  loadLayers(serializedLayers) {
    this.layers = (serializedLayers || []).map((l) => ({ ...l, id: l.id || uid() }));
    this.selectedId = this.layers[0]?.id || null;
    this._particles.clear();
    this.onChange();
  }

  serializeLayers() {
    return this.layers.map((l) => ({ ...l }));
  }

  /* =========================================================================
     CUSTOM PRESET STORAGE (LOCALSTORAGE)
     ========================================================================= */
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

  static deleteCustomPreset(id) {
    const list = VisualEditor.loadCustomPresets().filter((p) => p.id !== id);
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

    const hitTestBody = (layer, nx, ny) => {
      return (
        nx >= layer.x - layer.w / 2 &&
        nx <= layer.x + layer.w / 2 &&
        ny >= layer.y - layer.h / 2 &&
        ny <= layer.y + layer.h / 2
      );
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (!this.editMode) return;
      const { nx, ny, rect } = getNorm(e);

      // 1. Check resize handles of currently selected layer first
      const sel = this.selectedLayer;
      if (sel && sel.visible) {
        const handle = hitTestHandle(sel, nx, ny, rect);
        if (handle) {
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

      // 2. Hit-test top-most visible layer body
      for (let i = this.layers.length - 1; i >= 0; i--) {
        const layer = this.layers[i];
        if (!layer.visible) continue;
        if (hitTestBody(layer, nx, ny)) {
          this.selectedId = layer.id;
          canvas.setPointerCapture(e.pointerId);
          this.dragState = {
            mode: 'move',
            layerId: layer.id,
            startNx: nx,
            startNy: ny,
            orig: { x: layer.x, y: layer.y, w: layer.w, h: layer.h },
          };
          this.onChange();
          return;
        }
      }

      // Clicked empty space -> deselect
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
        // Hover cursor feedback
        const sel = this.selectedLayer;
        if (sel && sel.visible) {
          const h = hitTestHandle(sel, nx, ny, rect);
          if (h === 'nw' || h === 'se') {
            canvas.style.cursor = 'nwse-resize';
            return;
          }
          if (h === 'ne' || h === 'sw') {
            canvas.style.cursor = 'nesw-resize';
            return;
          }
        }
        for (let i = this.layers.length - 1; i >= 0; i--) {
          if (this.layers[i].visible && hitTestBody(this.layers[i], nx, ny)) {
            canvas.style.cursor = 'grab';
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

        // Magnetic snap to horizontal/vertical center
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
     RENDER ALL CUSTOM LAYERS (+ SELECTION HANDLES WHEN EDITING)
     ========================================================================= */
  render(ctx, width, height, audio, dt, trackMeta = {}, showHandles = false) {
    if (this.layers.length === 0) return;

    for (const layer of this.layers) {
      if (!layer.visible) continue;
      const cx = layer.x * width;
      const cy = layer.y * height;
      const bw = layer.w * width;
      const bh = layer.h * height;
      const bandVal = (audio[layer.band] ?? audio.energy) * layer.intensity;

      ctx.save();
      ctx.globalAlpha = layer.opacity;
      if (layer.style === 'glow') {
        ctx.shadowColor = layer.color;
        ctx.shadowBlur = Math.min(width, height) * 0.025;
      }

      switch (layer.type) {
        case 'radial_ring':
          this._drawRadialRing(ctx, cx, cy, bw, bh, audio, layer, bandVal);
          break;
        case 'bars':
          this._drawBars(ctx, cx, cy, bw, bh, audio, layer, bandVal);
          break;
        case 'waveform':
          this._drawWaveform(ctx, cx, cy, bw, bh, audio, layer, bandVal);
          break;
        case 'orb':
          this._drawOrb(ctx, cx, cy, bw, bh, audio, layer, bandVal);
          break;
        case 'particles':
          this._drawParticles(ctx, cx, cy, bw, bh, audio, layer, dt, bandVal);
          break;
        case 'title_card':
          this._drawTitleCard(ctx, cx, cy, bw, bh, layer, trackMeta);
          break;
        case 'progress_bar':
          this._drawProgressBar(ctx, cx, cy, bw, bh, layer, trackMeta);
          break;
        case 'custom_text':
          this._drawCustomText(ctx, cx, cy, bw, bh, layer, bandVal);
          break;
      }
      ctx.restore();
    }

    // Editor selection box, corner resize handles & magnetic center snap guides (preview only!)
    if (showHandles && this.editMode) {
      this._drawEditorGuides(ctx, width, height);
    }
  }

  _drawRadialRing(ctx, cx, cy, bw, bh, audio, layer, bandVal) {
    const rBase = Math.min(bw, bh) * 0.34 * (1 + bandVal * 0.14);
    const bars = Math.max(16, Math.min(96, layer.barsCount || 48));
    const freq = audio.freq;
    const fLen = freq.length;
    const maxSpike = Math.min(bw, bh) * 0.2 * layer.intensity;

    ctx.strokeStyle = layer.color;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, (Math.min(bw, bh) / bars) * 1.15);

    for (let i = 0; i < bars; i++) {
      const a = (i / bars) * Math.PI * 2 - Math.PI / 2;
      const fVal = freq[Math.floor((i / bars) * Math.min(140, fLen)) % fLen] / 255;
      const len = 4 + fVal * maxSpike;
      const x1 = cx + Math.cos(a) * rBase;
      const y1 = cy + Math.sin(a) * rBase;
      const x2 = cx + Math.cos(a) * (rBase + len);
      const y2 = cy + Math.sin(a) * (rBase + len);
      ctx.strokeStyle = i % 2 === 0 ? layer.color : layer.accent;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    ctx.strokeStyle = hexToRgba(layer.color, 0.35);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rBase * 0.92, 0, Math.PI * 2);
    ctx.stroke();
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
      const bx = left + i * (barW + gap);
      const by = cy - h / 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, h, barW / 2);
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
      const v = ((tData[i] - 128) / 128) * layer.intensity;
      const y = cy + v * (bh * 0.55);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  _drawOrb(ctx, cx, cy, bw, bh, audio, layer, bandVal) {
    const r = Math.min(bw, bh) * 0.36 * (0.92 + bandVal * 0.22 + audio.beat * 0.08);
    const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.05, cx, cy, r * 1.45);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.32, layer.color);
    grad.addColorStop(0.75, hexToRgba(layer.accent, 0.4));
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hexToRgba('#ffffff', 0.45);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.06, 0, Math.PI * 2);
    ctx.stroke();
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
      if (p.ry < -0.5) {
        p.ry = 0.5;
        p.rx = Math.random() - 0.5;
      }
      if (p.rx < -0.5) p.rx = 0.5;
      if (p.rx > 0.5) p.rx = -0.5;
      const px = cx + p.rx * bw;
      const py = cy + p.ry * bh;
      ctx.fillStyle = p.alt ? layer.accent : layer.color;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1, p.size * (0.7 + bandVal * 0.7)), 0, Math.PI * 2);
      ctx.fill();
    }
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

  _drawCustomText(ctx, cx, cy, bw, bh, layer, bandVal) {
    const text = layer.text || '@musica';
    const size = Math.max(12, Math.round(bh * 0.55 * (1 + bandVal * 0.06)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${size}px "Inter", -apple-system, sans-serif`;
    ctx.fillStyle = layer.color;
    ctx.fillText(text, cx, cy, bw);
  }

  _drawEditorGuides(ctx, width, height) {
    ctx.save();
    // Center magnetic snap guides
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

    // Bounding box & 4 crisp corner handles for selected layer
    const sel = this.selectedLayer;
    if (sel && sel.visible) {
      const left = (sel.x - sel.w / 2) * width;
      const top = (sel.y - sel.h / 2) * height;
      const bw = sel.w * width;
      const bh = sel.h * height;

      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left, top, bw, bh);

      const hSize = 9;
      const corners = [
        [left, top],
        [left + bw, top],
        [left, top + bh],
        [left + bw, top + bh],
      ];
      for (const [hx, hy] of corners) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.5;
        ctx.fillRect(hx - hSize / 2, hy - hSize / 2, hSize, hSize);
        ctx.strokeRect(hx - hSize / 2, hy - hSize / 2, hSize, hSize);
      }
    }
    ctx.restore();
  }
}
