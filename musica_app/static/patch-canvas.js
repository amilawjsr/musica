/**
 * MUSICA 3.0 | Song Decomposer & Interactive Visual Patch Canvas
 * Breaks any uploaded song into musical and audio-engineering constituents,
 * lets users visually wire constituents to modular visual elements with sub-configurations,
 * and compiles the patch graph into the live visualization engine.
 */

import { COMPONENT_TYPES } from './editor.js';

export const MUSICAL_CONSTITUENTS = [
  // Musician Dimensions
  {
    id: 'beat',
    name: 'Tempo & Beat',
    group: 'musical',
    detail: 'Rhythm pulse & BPM',
    color: '#f472b6',
    icon: '◉',
  },
  {
    id: 'pitch',
    name: 'Pitch & Note',
    group: 'musical',
    detail: 'Dominant melodic tone',
    color: '#a78bfa',
    icon: '♪',
  },
  {
    id: 'mid',
    name: 'Melody & Vocals',
    group: 'musical',
    detail: '300 Hz to 2.5 kHz',
    color: '#38bdf8',
    icon: '〰',
  },
  {
    id: 'bass',
    name: 'Groove & Bassline',
    group: 'musical',
    detail: '60 Hz to 250 Hz',
    color: '#818cf8',
    icon: '◈',
  },
  {
    id: 'energy',
    name: 'Dynamics & Loudness',
    group: 'musical',
    detail: 'Overall RMS power',
    color: '#34d399',
    icon: '✦',
  },
  // Audio Engineer Dimensions
  {
    id: 'subBass',
    name: 'Sub-Bass & Kick',
    group: 'engineering',
    detail: '20 Hz to 80 Hz punch',
    color: '#fb7185',
    icon: '⊙',
  },
  {
    id: 'transient',
    name: 'Transients & Attack',
    group: 'engineering',
    detail: 'Snare & drum onset flux',
    color: '#fbbf24',
    icon: '⚡',
  },
  {
    id: 'high',
    name: 'Presence & Treble',
    group: 'engineering',
    detail: '4 kHz to 16 kHz air',
    color: '#22d3ee',
    icon: '✧',
  },
  {
    id: 'centroid',
    name: 'Spectral Brilliance',
    group: 'engineering',
    detail: 'Tonal brightness center',
    color: '#c084fc',
    icon: '◇',
  },
  {
    id: 'spread',
    name: 'Harmonic Spread',
    group: 'engineering',
    detail: 'Chord & timbre density',
    color: '#2dd4bf',
    icon: '⬡',
  },
];

export const REACTION_TARGETS = [
  { id: 'scale', label: 'Scale Pulse' },
  { id: 'glow', label: 'Glow Surge' },
  { id: 'spin', label: 'Rotation Spin' },
  { id: 'flash', label: 'Opacity Flash' },
  { id: 'lift', label: 'Vertical Float' },
  { id: 'hue', label: 'Chromatic Shift' },
];

let nodeSeq = 1;
let connSeq = 1;

function makeNodeId() {
  return `vnode_${Date.now().toString(36)}_${nodeSeq++}`;
}

function makeConnId() {
  return `conn_${Date.now().toString(36)}_${connSeq++}`;
}

function rgbToHex(rgb) {
  if (!Array.isArray(rgb) || rgb.length < 3) return '#a78bfa';
  return '#' + rgb.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

export class PatchGraph {
  constructor() {
    this.backgroundPresetId = 'cosmic-nebula';
    this.nodes = [];
    this.connections = [];
    this.selectedNodeId = null;
    this.selectedConnId = null;
    this.dirty = true;
    this.compiledSummary = null;
    this.userCustomized = false;
  }

  get selectedNode() {
    return this.nodes.find((n) => n.id === this.selectedNodeId) || null;
  }

  get selectedConnection() {
    return this.connections.find((c) => c.id === this.selectedConnId) || null;
  }

  addVisualNode(type, overrides = {}) {
    const spec = COMPONENT_TYPES.find((c) => c.type === type) || COMPONENT_TYPES[0];
    const node = {
      id: makeNodeId(),
      type: spec.type,
      name: overrides.name || spec.name,
      icon: spec.icon,
      x: overrides.x ?? spec.defaultBox.x,
      y: overrides.y ?? spec.defaultBox.y,
      w: overrides.w ?? spec.defaultBox.w,
      h: overrides.h ?? spec.defaultBox.h,
      color: overrides.color || '#a78bfa',
      accent: overrides.accent || '#22d3ee',
      opacity: overrides.opacity ?? 0.94,
      intensity: overrides.intensity ?? 1.15,
      style: overrides.style || 'glow',
      defaultTarget: overrides.defaultTarget || 'scale',
      text: overrides.text || (spec.type === 'kinetic_text' ? 'FEEL THE SOUND' : spec.type === 'custom_text' ? 'MUSICA STUDIO' : ''),
    };
    this.nodes.push(node);
    this.selectedNodeId = node.id;
    this.selectedConnId = null;
    this.dirty = true;
    return node;
  }

  removeVisualNode(nodeId) {
    this.nodes = this.nodes.filter((n) => n.id !== nodeId);
    this.connections = this.connections.filter((c) => c.nodeId !== nodeId);
    if (this.selectedNodeId === nodeId) {
      this.selectedNodeId = this.nodes[0]?.id || null;
    }
    this.dirty = true;
  }

  updateVisualNode(nodeId, patch) {
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!node) return null;
    Object.assign(node, patch);
    if (patch.defaultTarget) {
      for (const c of this.connections) {
        if (c.nodeId === nodeId) c.target = patch.defaultTarget;
      }
    }
    this.dirty = true;
    return node;
  }

  connect(sourceId, nodeId, target = null, weight = 1.0) {
    const src = MUSICAL_CONSTITUENTS.find((m) => m.id === sourceId);
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!src || !node) return null;

    const resolvedTarget = target || node.defaultTarget || 'scale';
    const existing = this.connections.find(
      (c) => c.sourceId === sourceId && c.nodeId === nodeId
    );
    if (existing) {
      existing.target = resolvedTarget;
      existing.weight = weight;
      this.selectedConnId = existing.id;
      this.dirty = true;
      return existing;
    }

    const conn = {
      id: makeConnId(),
      sourceId,
      nodeId,
      target: resolvedTarget,
      weight,
    };
    this.connections.push(conn);
    this.selectedConnId = conn.id;
    this.selectedNodeId = nodeId;
    this.dirty = true;
    return conn;
  }

  disconnect(connId) {
    this.connections = this.connections.filter((c) => c.id !== connId);
    if (this.selectedConnId === connId) this.selectedConnId = null;
    this.dirty = true;
  }

  updateConnection(connId, patch) {
    const conn = this.connections.find((c) => c.id === connId);
    if (!conn) return null;
    Object.assign(conn, patch);
    this.dirty = true;
    return conn;
  }

  clear() {
    this.nodes = [];
    this.connections = [];
    this.selectedNodeId = null;
    this.selectedConnId = null;
    this.dirty = true;
  }

  /**
   * Intelligently maps the uploaded song's analyzed musical fingerprint
   * to a curated set of visual elements and multi-dimensional cables.
   */
  smartAutoMap(songProfile = null, presets = [], palettes = {}) {
    this.clear();
    const strengths = songProfile?.strengths || {
      subBass: 0.78,
      beat: 0.75,
      mid: 0.72,
      pitch: 0.68,
      high: 0.64,
      transient: 0.62,
      bass: 0.7,
      energy: 0.72,
      centroid: 0.58,
      spread: 0.6,
    };

    const tag = songProfile?.profileTag || 'Balanced Dynamic';
    let targetPresetId = 'cosmic-nebula';
    if (tag === 'Bass & Beat Driven') targetPresetId = 'hyperwarp-portal';
    else if (tag === 'Vocal & Melodic') targetPresetId = 'aurora-silk';
    else if (tag === 'Bright & Percussive') targetPresetId = 'prism-cathedral';
    else if (tag === 'Ambient Atmospheric') targetPresetId = 'bioluminescent-abyss';

    const matchedPreset = presets.find((p) => p.id === targetPresetId) || presets[0];
    this.backgroundPresetId = matchedPreset?.id || 'cosmic-nebula';
    const pal = palettes[matchedPreset?.palette] || Object.values(palettes)[0];
    const c1 = rgbToHex(pal?.colors?.[0] || [139, 92, 246]);
    const c2 = rgbToHex(pal?.colors?.[1] || [34, 211, 238]);
    const c3 = rgbToHex(pal?.colors?.[2] || [236, 72, 153]);
    const c4 = rgbToHex(pal?.colors?.[3] || [251, 191, 36]);

    const aura = this.addVisualNode('fluid_aura', {
      x: 0.5, y: 0.44, w: 0.58, h: 0.46, color: c1, accent: c2, style: 'glow', intensity: 1.25, defaultTarget: 'scale',
    });
    const ring = this.addVisualNode('radial_ring', {
      x: 0.5, y: 0.44, w: 0.52, h: 0.48, color: c2, accent: c3, style: 'glow', intensity: 1.15, defaultTarget: 'spin',
    });
    const pulse = this.addVisualNode('shockwave_ring', {
      x: 0.5, y: 0.44, w: 0.68, h: 0.54, color: c3, accent: c2, style: 'glow', intensity: 1.35, defaultTarget: 'scale',
    });
    const wave = this.addVisualNode('waveform', {
      x: 0.5, y: 0.72, w: 0.8, h: 0.16, color: c2, accent: c4, style: 'glow', intensity: 1.1, defaultTarget: 'glow',
    });
    const particles = this.addVisualNode('particles', {
      x: 0.5, y: 0.46, w: 0.84, h: 0.64, color: c4, accent: c1, style: 'flat', intensity: 1.05, defaultTarget: 'lift',
    });

    // Intelligent wiring based on song strengths
    this.connect(strengths.subBass >= strengths.bass ? 'subBass' : 'bass', aura.id, 'scale', 1.15);
    this.connect('pitch', aura.id, 'hue', 0.9);
    this.connect('beat', pulse.id, 'scale', 1.25);
    this.connect('mid', wave.id, 'glow', 1.1);
    this.connect(strengths.centroid >= 0.55 ? 'centroid' : 'spread', ring.id, 'spin', 1.05);
    this.connect(strengths.transient >= strengths.high ? 'transient' : 'high', particles.id, 'lift', 1.15);

    this.selectedNodeId = aura.id;
    this.selectedConnId = null;
    this.dirty = true;
    return { nodes: this.nodes.length, connections: this.connections.length };
  }

  /**
   * Generates a fresh random combination of background engine, visual elements,
   * sub-configurations, and musical-to-visual patch cables (thousands of combinations).
   */
  randomizePatch(presets = [], palettes = {}) {
    this.clear();
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const preset = presets.length ? pick(presets) : { id: 'cosmic-nebula', palette: 'nebula' };
    this.backgroundPresetId = preset.id;

    const pal = palettes[preset.palette] || Object.values(palettes)[0];
    const paletteHexes = (pal?.colors || [[139, 92, 246], [34, 211, 238], [236, 72, 153], [251, 191, 36]]).map(rgbToHex);

    const visualPool = COMPONENT_TYPES.filter((c) => c.group !== 'ui');
    const shuffledVisuals = [...visualPool].sort(() => Math.random() - 0.5);
    const count = 4 + Math.floor(Math.random() * 2); // 4 or 5 visual elements
    const chosen = shuffledVisuals.slice(0, count);

    const targets = REACTION_TARGETS.map((t) => t.id);
    const shuffledSources = [...MUSICAL_CONSTITUENTS].sort(() => Math.random() - 0.5);

    chosen.forEach((spec, idx) => {
      const target = pick(targets);
      const node = this.addVisualNode(spec.type, {
        color: paletteHexes[idx % paletteHexes.length],
        accent: paletteHexes[(idx + 1) % paletteHexes.length],
        style: Math.random() > 0.3 ? 'glow' : 'flat',
        opacity: Number((0.78 + Math.random() * 0.22).toFixed(2)),
        intensity: Number((0.85 + Math.random() * 0.75).toFixed(2)),
        defaultTarget: target,
      });
      const src = shuffledSources[idx % shuffledSources.length];
      this.connect(src.id, node.id, target, Number((0.85 + Math.random() * 0.45).toFixed(2)));
    });

    // Add 1 to 2 extra cross-dimension links for rich multi-dimensional synergy
    const extraLinks = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < extraLinks; i++) {
      const src = shuffledSources[(count + i) % shuffledSources.length];
      const node = pick(this.nodes);
      const target = pick(targets);
      this.connect(src.id, node.id, target, 0.9);
    }

    this.selectedNodeId = this.nodes[0]?.id || null;
    this.selectedConnId = null;
    this.dirty = true;
    return { nodes: this.nodes.length, connections: this.connections.length, presetId: this.backgroundPresetId };
  }

  /**
   * Compiles the node-and-cable Patch Graph into the live SurrealVisualEngine and VisualEditor.
   */
  compile(visualEngine, visualEditor, presets = []) {
    const preset = presets.find((p) => p.id === this.backgroundPresetId) || presets[0];
    if (preset && visualEngine) {
      visualEngine.applyPreset(preset);
    }

    const compiledLayers = this.nodes.map((node) => {
      const incoming = this.connections.filter((c) => c.nodeId === node.id);
      const primary = incoming[0];
      return {
        type: node.type,
        name: node.name,
        x: node.x,
        y: node.y,
        w: node.w,
        h: node.h,
        color: node.color,
        accent: node.accent,
        opacity: node.opacity,
        intensity: node.intensity,
        style: node.style,
        band: primary?.sourceId || 'energy',
        mapTarget: primary?.target || node.defaultTarget || 'scale',
        bindings: incoming.map((c) => ({
          source: c.sourceId,
          target: c.target,
          weight: c.weight,
        })),
        text: node.text || '',
        visible: true,
        locked: false,
      };
    });

    if (visualEditor) {
      visualEditor.setLayers(compiledLayers);
    }

    this.dirty = false;
    this.compiledSummary = {
      elementCount: compiledLayers.length,
      connectionCount: this.connections.length,
      presetName: preset?.name || 'Custom Patch',
      presetId: preset?.id || this.backgroundPresetId,
    };
    return this.compiledSummary;
  }
}

/* =========================================================================
   INTERACTIVE VISUAL PATCH CANVAS UI CONTROLLER
   ========================================================================= */
export class PatchCanvasUI {
  constructor({
    graph,
    elements,
    onCompile,
    onAutoMap,
    onRandomize,
    onToast,
  }) {
    this.graph = graph;
    this.el = elements;
    this.onCompile = onCompile || (() => {});
    this.onAutoMap = onAutoMap || (() => {});
    this.onRandomize = onRandomize || (() => {});
    this.onToast = onToast || (() => {});

    this.armedSourceId = null;
    this.dragWire = null;
    this.lastTelemetryTs = 0;

    this._meterFills = new Map();
    this._meterValues = new Map();
    this._cablePaths = new Map();

    this._bindEvents();
  }

  _bindEvents() {
    const {
      autoMapBtn,
      randomPatchBtn,
      clearPatchBtn,
      compilePatchBtn,
      addNodeBtn,
      addNodeMenu,
      svgLayer,
      boardEl,
      subTargetSelect,
      subIntensity,
      subOpacity,
      subColor,
      subAccent,
      subStyleGroup,
      subTextInput,
      subDeleteBtn,
    } = this.el;

    autoMapBtn?.addEventListener('click', () => this.onAutoMap());
    randomPatchBtn?.addEventListener('click', () => this.onRandomize());
    clearPatchBtn?.addEventListener('click', () => {
      this.graph.clear();
      this.graph.userCustomized = true;
      this.armedSourceId = null;
      this.render();
      this.onToast('Cleared patch canvas. Add elements or click Smart Auto-Map');
    });
    compilePatchBtn?.addEventListener('click', () => this.onCompile());

    addNodeBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      addNodeMenu?.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (addNodeMenu && !addNodeMenu.classList.contains('hidden')) {
        if (!addNodeMenu.contains(e.target) && e.target !== addNodeBtn) {
          addNodeMenu.classList.add('hidden');
        }
      }
    });

    // Populate Add Visual Element picker menu
    if (addNodeMenu) {
      addNodeMenu.innerHTML = '';
      for (const spec of COMPONENT_TYPES) {
        const btn = document.createElement('button');
        btn.className = 'patch-picker-item';
        btn.innerHTML = `<span class="patch-picker-icon">${spec.icon}</span><span>${spec.name}</span>`;
        btn.addEventListener('click', () => {
          const node = this.graph.addVisualNode(spec.type);
          this.graph.userCustomized = true;
          addNodeMenu.classList.add('hidden');
          this.render();
          this.onToast(`Added ${node.name}. Wire a musical component from the left`);
        });
        addNodeMenu.appendChild(btn);
      }
    }

    // Sub-configuration controls for selected visual element
    subTargetSelect?.addEventListener('change', () => {
      const node = this.graph.selectedNode;
      if (!node) return;
      this.graph.updateVisualNode(node.id, { defaultTarget: subTargetSelect.value });
      this.graph.userCustomized = true;
      this.render();
    });

    subIntensity?.addEventListener('input', () => {
      const node = this.graph.selectedNode;
      if (!node) return;
      const val = Number(subIntensity.value);
      this.graph.updateVisualNode(node.id, { intensity: val });
      if (this.el.valSubIntensity) this.el.valSubIntensity.textContent = `${val.toFixed(2)}x`;
      this._updateCompileBadge();
    });

    subOpacity?.addEventListener('input', () => {
      const node = this.graph.selectedNode;
      if (!node) return;
      const val = Number(subOpacity.value);
      this.graph.updateVisualNode(node.id, { opacity: val });
      if (this.el.valSubOpacity) this.el.valSubOpacity.textContent = `${Math.round(val * 100)}%`;
      this._updateCompileBadge();
    });

    subColor?.addEventListener('input', () => {
      const node = this.graph.selectedNode;
      if (!node) return;
      this.graph.updateVisualNode(node.id, { color: subColor.value });
      this.render();
    });

    subAccent?.addEventListener('input', () => {
      const node = this.graph.selectedNode;
      if (!node) return;
      this.graph.updateVisualNode(node.id, { accent: subAccent.value });
      this.render();
    });

    subStyleGroup?.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      const node = this.graph.selectedNode;
      if (!btn || !node) return;
      this.graph.updateVisualNode(node.id, { style: btn.dataset.style });
      this.render();
    });

    subTextInput?.addEventListener('input', () => {
      const node = this.graph.selectedNode;
      if (!node) return;
      this.graph.updateVisualNode(node.id, { text: subTextInput.value });
      this._updateCompileBadge();
    });

    subDeleteBtn?.addEventListener('click', () => {
      const node = this.graph.selectedNode;
      if (!node) return;
      this.graph.removeVisualNode(node.id);
      this.graph.userCustomized = true;
      this.render();
    });

    // Pointer drag-to-connect live wire across the Patch Board
    if (boardEl) {
      boardEl.addEventListener('pointermove', (e) => {
        if (!this.dragWire) return;
        const rect = boardEl.getBoundingClientRect();
        this.dragWire.x2 = e.clientX - rect.left;
        this.dragWire.y2 = e.clientY - rect.top;
        this.drawCables();
      });

      window.addEventListener('pointerup', (e) => {
        if (!this.dragWire) return;
        const targetEl = document.elementFromPoint(e.clientX, e.clientY);
        const nodeCard = targetEl?.closest?.('[data-vnode-id]');
        if (nodeCard) {
          const nodeId = nodeCard.dataset.vnodeId;
          this.graph.connect(this.dragWire.sourceId, nodeId);
          this.graph.userCustomized = true;
          this.armedSourceId = null;
          this.dragWire = null;
          this.render();
          this.onToast('Connected component to visual element. Click Compile to apply', 2200);
          return;
        }
        this.dragWire = null;
        this.drawCables();
      });
    }

    // Recompute SVG Bezier cables on resize or column scroll
    window.addEventListener('resize', () => this.drawCables());
    this.el.sourcesCol?.addEventListener('scroll', () => this.drawCables());
    this.el.nodesCol?.addEventListener('scroll', () => this.drawCables());
    if (svgLayer) {
      svgLayer.addEventListener('click', (e) => {
        const hit = e.target.closest?.('[data-conn-id]');
        if (!hit) return;
        const connId = hit.dataset.connId;
        this.graph.disconnect(connId);
        this.graph.userCustomized = true;
        this.render();
        this.onToast('Removed connection', 1600);
      });
    }
  }

  renderSongProfile(profile, trackName = '') {
    if (!this.el.profileStrip) return;
    if (!profile) {
      this.el.profileStrip.innerHTML = `
        <span class="intel-chip">Upload a song or play Demo to decompose musical dimensions</span>
      `;
      return;
    }
    this.el.profileStrip.innerHTML = `
      <span class="intel-chip accent">${profile.profileTag}</span>
      <span class="intel-chip"><strong id="intelBpm">${profile.bpm}</strong> BPM</span>
      <span class="intel-chip">Pitch <strong id="intelNote">${profile.dominantNote}</strong> (${profile.dominantHz} Hz)</span>
      ${trackName ? `<span class="intel-chip muted">${trackName}</span>` : ''}
    `;
  }

  render(songProfile = null) {
    this._renderSources(songProfile);
    this._renderVisualNodes();
    this._renderSubConfig();
    this._updateCompileBadge();
    requestAnimationFrame(() => this.drawCables());
  }

  _renderSources(songProfile) {
    const col = this.el.sourcesCol;
    if (!col) return;
    col.innerHTML = '';
    this._meterFills.clear();
    this._meterValues.clear();

    const groups = [
      { id: 'musical', title: 'Musical Dimensions' },
      { id: 'engineering', title: 'Audio Engineering' },
    ];

    for (const grp of groups) {
      const heading = document.createElement('div');
      heading.className = 'patch-group-label';
      heading.textContent = grp.title;
      col.appendChild(heading);

      for (const item of MUSICAL_CONSTITUENTS.filter((m) => m.group === grp.id)) {
        const linkCount = this.graph.connections.filter((c) => c.sourceId === item.id).length;
        const strengthPct = songProfile?.strengths?.[item.id]
          ? Math.round(songProfile.strengths[item.id] * 100)
          : null;

        const card = document.createElement('div');
        card.className = `patch-source-card${this.armedSourceId === item.id ? ' armed' : ''}${linkCount > 0 ? ' linked' : ''}`;
        card.dataset.sourceId = item.id;
        card.style.setProperty('--node-color', item.color);

        card.innerHTML = `
          <div class="patch-source-main">
            <div class="patch-source-head">
              <span class="patch-node-icon">${item.icon}</span>
              <span class="patch-node-name">${item.name}</span>
              <span class="patch-live-val" data-val-id="${item.id}">${strengthPct !== null ? `${strengthPct}%` : '0%'}</span>
            </div>
            <div class="patch-source-detail">${item.detail}</div>
            <div class="patch-meter-track">
              <div class="patch-meter-fill" data-meter-id="${item.id}" style="width: ${strengthPct || 12}%"></div>
            </div>
          </div>
          <button class="patch-port patch-port-out${linkCount > 0 ? ' active' : ''}" data-port-out="${item.id}" title="Drag or click to connect ${item.name}">
            <span></span>
          </button>
        `;

        const fillEl = card.querySelector(`[data-meter-id="${item.id}"]`);
        const valEl = card.querySelector(`[data-val-id="${item.id}"]`);
        if (fillEl) this._meterFills.set(item.id, fillEl);
        if (valEl) this._meterValues.set(item.id, valEl);

        const portBtn = card.querySelector('[data-port-out]');
        const startConnect = (e) => {
          e.stopPropagation();
          const boardRect = this.el.boardEl.getBoundingClientRect();
          const portRect = portBtn.getBoundingClientRect();
          this.dragWire = {
            sourceId: item.id,
            color: item.color,
            x1: portRect.left + portRect.width / 2 - boardRect.left,
            y1: portRect.top + portRect.height / 2 - boardRect.top,
            x2: e.clientX - boardRect.left,
            y2: e.clientY - boardRect.top,
          };
          this.armedSourceId = this.armedSourceId === item.id ? null : item.id;
          this._renderSourcesHighlight();
        };

        portBtn.addEventListener('pointerdown', startConnect);
        card.addEventListener('click', () => {
          this.armedSourceId = this.armedSourceId === item.id ? null : item.id;
          this._renderSourcesHighlight();
          if (this.armedSourceId) {
            this.onToast(`Selected ${item.name}. Now click any visual element on the right to connect`, 2200);
          }
        });

        col.appendChild(card);
      }
    }
  }

  _renderSourcesHighlight() {
    if (!this.el.sourcesCol) return;
    this.el.sourcesCol.querySelectorAll('.patch-source-card').forEach((card) => {
      card.classList.toggle('armed', card.dataset.sourceId === this.armedSourceId);
    });
  }

  _renderVisualNodes() {
    const col = this.el.nodesCol;
    if (!col) return;
    col.innerHTML = '';

    if (!this.graph.nodes.length) {
      col.innerHTML = `
        <div class="patch-empty-nodes">
          No visual elements yet. Click <strong>+ Add Element</strong>, <strong>Smart Auto-Map</strong>, or <strong>Surprise Patch</strong>.
        </div>
      `;
      return;
    }

    for (const node of this.graph.nodes) {
      const incoming = this.graph.connections.filter((c) => c.nodeId === node.id);
      const isSelected = node.id === this.graph.selectedNodeId;
      const card = document.createElement('div');
      card.className = `patch-vnode-card${isSelected ? ' active' : ''}${incoming.length > 0 ? ' linked' : ''}`;
      card.dataset.vnodeId = node.id;
      card.style.setProperty('--vnode-color', node.color);
      card.style.setProperty('--vnode-accent', node.accent);

      const badgesHtml = incoming.length
        ? incoming
            .map((c) => {
              const src = MUSICAL_CONSTITUENTS.find((m) => m.id === c.sourceId);
              const tgt = REACTION_TARGETS.find((t) => t.id === c.target);
              return `<span class="patch-link-chip" style="border-color:${src?.color || '#8b5cf6'}">${src?.name || c.sourceId} to ${tgt?.label || c.target}</span>`;
            })
            .join('')
        : '<span class="patch-link-chip empty">Unmapped (click a left component)</span>';

      card.innerHTML = `
        <button class="patch-port patch-port-in${incoming.length > 0 ? ' active' : ''}" data-port-in="${node.id}" title="Connect musical component to ${node.name}">
          <span></span>
        </button>
        <div class="patch-vnode-main">
          <div class="patch-vnode-head">
            <span class="patch-vnode-swatch" style="background: linear-gradient(135deg, ${node.color}, ${node.accent})"></span>
            <span class="patch-node-icon">${node.icon}</span>
            <span class="patch-node-name">${node.name}</span>
            <span class="patch-vnode-style">${node.style}</span>
          </div>
          <div class="patch-link-chips">${badgesHtml}</div>
        </div>
      `;

      card.addEventListener('click', () => {
        if (this.armedSourceId) {
          this.graph.connect(this.armedSourceId, node.id);
          this.graph.userCustomized = true;
          this.armedSourceId = null;
          this.render();
          this.onToast(`Connected to ${node.name}. Click Compile to update preview`, 2000);
          return;
        }
        this.graph.selectedNodeId = node.id;
        this.render();
      });

      col.appendChild(card);
    }
  }

  _renderSubConfig() {
    const box = this.el.subConfigBox;
    if (!box) return;
    const node = this.graph.selectedNode;
    if (!node) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    if (this.el.subNodeTitle) this.el.subNodeTitle.textContent = `${node.icon} ${node.name} Sub-Config`;
    if (this.el.subTargetSelect) this.el.subTargetSelect.value = node.defaultTarget || 'scale';
    if (this.el.subIntensity) this.el.subIntensity.value = String(node.intensity ?? 1.15);
    if (this.el.valSubIntensity) this.el.valSubIntensity.textContent = `${(node.intensity ?? 1.15).toFixed(2)}x`;
    if (this.el.subOpacity) this.el.subOpacity.value = String(node.opacity ?? 0.94);
    if (this.el.valSubOpacity) this.el.valSubOpacity.textContent = `${Math.round((node.opacity ?? 0.94) * 100)}%`;
    if (this.el.subColor) this.el.subColor.value = node.color || '#a78bfa';
    if (this.el.subAccent) this.el.subAccent.value = node.accent || '#22d3ee';
    if (this.el.subStyleGroup) {
      this.el.subStyleGroup.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.style === (node.style || 'glow'));
      });
    }
    if (this.el.subTextWrap && this.el.subTextInput) {
      const hasText = node.type === 'custom_text' || node.type === 'kinetic_text';
      this.el.subTextWrap.classList.toggle('hidden', !hasText);
      if (hasText) this.el.subTextInput.value = node.text || '';
    }
  }

  _updateCompileBadge() {
    const badge = this.el.compileStatus;
    const btn = this.el.compilePatchBtn;
    if (!badge) return;
    if (this.graph.dirty) {
      badge.textContent = `Draft: ${this.graph.connections.length} links, ${this.graph.nodes.length} elements`;
      badge.classList.add('dirty');
      btn?.classList.add('needs-compile');
    } else if (this.graph.compiledSummary) {
      const s = this.graph.compiledSummary;
      badge.textContent = `Compiled: ${s.connectionCount} links, ${s.elementCount} elements`;
      badge.classList.remove('dirty');
      btn?.classList.remove('needs-compile');
    }
  }

  drawCables() {
    const svg = this.el.svgLayer;
    const board = this.el.boardEl;
    if (!svg || !board) return;

    const boardRect = board.getBoundingClientRect();
    if (boardRect.width === 0 || boardRect.height === 0) return;
    svg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);
    svg.innerHTML = '';
    this._cablePaths.clear();

    const makeCurve = (x1, y1, x2, y2) => {
      const dx = Math.max(44, Math.abs(x2 - x1) * 0.48);
      return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
    };

    for (const conn of this.graph.connections) {
      const outPort = board.querySelector(`[data-port-out="${conn.sourceId}"]`);
      const inPort = board.querySelector(`[data-port-in="${conn.nodeId}"]`);
      if (!outPort || !inPort) continue;

      const r1 = outPort.getBoundingClientRect();
      const r2 = inPort.getBoundingClientRect();
      const x1 = r1.left + r1.width / 2 - boardRect.left;
      const y1 = r1.top + r1.height / 2 - boardRect.top;
      const x2 = r2.left + r2.width / 2 - boardRect.left;
      const y2 = r2.top + r2.height / 2 - boardRect.top;

      const src = MUSICAL_CONSTITUENTS.find((m) => m.id === conn.sourceId);
      const color = src?.color || '#8b5cf6';
      const d = makeCurve(x1, y1, x2, y2);

      // Soft glow underlay
      const glow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      glow.setAttribute('d', d);
      glow.setAttribute('fill', 'none');
      glow.setAttribute('stroke', color);
      glow.setAttribute('stroke-width', '5');
      glow.setAttribute('stroke-opacity', '0.22');
      glow.setAttribute('class', 'patch-cable-glow');
      svg.appendChild(glow);

      // Crisp interactive cable
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', '2.2');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('data-conn-id', conn.id);
      path.setAttribute('class', 'patch-cable-line');
      const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      title.textContent = `${src?.name || conn.sourceId} to ${conn.target} (click cable to remove)`;
      path.appendChild(title);
      svg.appendChild(path);

      this._cablePaths.set(conn.id, { path, glow, sourceId: conn.sourceId });
    }

    // Active drag preview wire
    if (this.dragWire) {
      const preview = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      preview.setAttribute('d', makeCurve(this.dragWire.x1, this.dragWire.y1, this.dragWire.x2, this.dragWire.y2));
      preview.setAttribute('fill', 'none');
      preview.setAttribute('stroke', this.dragWire.color || '#22d3ee');
      preview.setAttribute('stroke-width', '2.4');
      preview.setAttribute('stroke-dasharray', '6 5');
      svg.appendChild(preview);
    }
  }

  updateTelemetry(sample, nowMs = performance.now()) {
    if (!sample || nowMs - this.lastTelemetryTs < 55) return;
    this.lastTelemetryTs = nowMs;

    for (const item of MUSICAL_CONSTITUENTS) {
      const raw = sample[item.id] ?? 0;
      const pct = Math.max(4, Math.min(100, Math.round(raw * 88)));
      const fill = this._meterFills.get(item.id);
      const valEl = this._meterValues.get(item.id);
      if (fill) fill.style.width = `${pct}%`;
      if (valEl) {
        if (item.id === 'beat' && sample.bpm) valEl.textContent = `${sample.bpm} BPM`;
        else if (item.id === 'pitch' && sample.noteName) valEl.textContent = sample.noteName;
        else valEl.textContent = `${Math.min(100, Math.round(raw * 100))}%`;
      }
    }

    // Pulse cable thickness and glow opacity with live musical energy
    for (const [, entry] of this._cablePaths) {
      const level = Math.min(1.2, sample[entry.sourceId] ?? 0);
      entry.path.setAttribute('stroke-width', (1.8 + level * 1.9).toFixed(2));
      entry.glow.setAttribute('stroke-opacity', (0.12 + level * 0.38).toFixed(2));
    }
  }
}
