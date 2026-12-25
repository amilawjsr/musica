/**
 * MUSICA 3.0 | Song Decomposer & Interactive Visual Patch Canvas
 * Breaks any uploaded song into musical and audio-engineering constituents,
 * lets users visually wire constituents to modular visual elements with sub-configurations,
 * and compiles the patch graph into the live visualization engine.
 */

import { COMPONENT_TYPES } from './editor.js';
import { iconSvg } from './icons.js';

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

export const SURPRISE_ARCHETYPES = [
  {
    id: 'kinetic-club-drop',
    name: 'Kinetic Club Drop',
    presetHints: ['hyperwarp-portal', 'cyber-grid', 'plasma-storm'],
    elements: [
      { type: 'fluid_aura', target: 'scale', source: 'subBass', style: 'glow' },
      { type: 'shockwave_ring', target: 'scale', source: 'beat', style: 'glow' },
      { type: 'bars', target: 'glow', source: 'transient', style: 'glow' },
      { type: 'kinetic_text', target: 'scale', source: 'bass', style: 'glow', text: 'FEEL THE DROP' },
      { type: 'particles', target: 'lift', source: 'high', style: 'flat' },
    ],
  },
  {
    id: 'ethereal-vocal-nebula',
    name: 'Ethereal Vocal Nebula',
    presetHints: ['aurora-silk', 'cosmic-nebula', 'sakura-clouds'],
    elements: [
      { type: 'fluid_aura', target: 'hue', source: 'pitch', style: 'glow' },
      { type: 'waveform', target: 'glow', source: 'mid', style: 'glow' },
      { type: 'orb', target: 'lift', source: 'energy', style: 'glow' },
      { type: 'particles', target: 'flash', source: 'centroid', style: 'glow' },
    ],
  },
  {
    id: 'sacred-geometry-mandala',
    name: 'Sacred Geometry Mandala',
    presetHints: ['sacred-mandala', 'prism-cathedral', 'solar-eclipse'],
    elements: [
      { type: 'prism_halo', target: 'spin', source: 'pitch', style: 'glow' },
      { type: 'radial_ring', target: 'scale', source: 'subBass', style: 'glow' },
      { type: 'neural_mesh', target: 'hue', source: 'spread', style: 'glow' },
      { type: 'shockwave_ring', target: 'flash', source: 'beat', style: 'glow' },
    ],
  },
  {
    id: 'cyber-vinyl-lofi',
    name: 'Cyber Vinyl Lo-Fi',
    presetHints: ['stardust-drift', 'bioluminescent-abyss', 'sakura-clouds'],
    elements: [
      { type: 'vinyl_disc', target: 'spin', source: 'bass', style: 'flat' },
      { type: 'waveform', target: 'glow', source: 'mid', style: 'glow' },
      { type: 'title_card', target: 'scale', source: 'energy', style: 'flat' },
      { type: 'progress_bar', target: 'glow', source: 'beat', style: 'flat' },
    ],
  },
  {
    id: 'quantum-neural-storm',
    name: 'Quantum Neural Storm',
    presetHints: ['quantum-web', 'ferrofluid-crown', 'hyperwarp-portal'],
    elements: [
      { type: 'neural_mesh', target: 'glow', source: 'transient', style: 'glow' },
      { type: 'orb', target: 'scale', source: 'subBass', style: 'glow' },
      { type: 'radial_ring', target: 'spin', source: 'centroid', style: 'glow' },
      { type: 'particles', target: 'hue', source: 'high', style: 'glow' },
      { type: 'shockwave_ring', target: 'scale', source: 'beat', style: 'glow' },
    ],
  },
  {
    id: 'prism-liquid-eclipse',
    name: 'Prism Liquid Eclipse',
    presetHints: ['solar-eclipse', 'liquid-ferrofluid', 'prism-cathedral'],
    elements: [
      { type: 'orb', target: 'hue', source: 'pitch', style: 'glow' },
      { type: 'prism_halo', target: 'spin', source: 'spread', style: 'glow' },
      { type: 'bars', target: 'scale', source: 'bass', style: 'glow' },
      { type: 'fluid_aura', target: 'flash', source: 'transient', style: 'glow' },
    ],
  },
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
   * Generates a fresh exciting combination using curated creative archetypes
   * mixed with procedural variation across presets, palettes, elements, and cables.
   */
  randomizePatch(presets = [], palettes = {}) {
    this.clear();
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const useArchetype = Math.random() < 0.72;
    let archetypeName = 'Procedural Remix';

    let preset = presets.length ? pick(presets) : { id: 'cosmic-nebula', palette: 'nebula' };

    if (useArchetype && SURPRISE_ARCHETYPES.length) {
      const idx = this._lastArchetypeIdx === undefined
        ? Math.floor(Math.random() * SURPRISE_ARCHETYPES.length)
        : (this._lastArchetypeIdx + 1) % SURPRISE_ARCHETYPES.length;
      this._lastArchetypeIdx = idx;
      const arch = SURPRISE_ARCHETYPES[idx];
      archetypeName = arch.name;

      const matched = arch.presetHints
        .map((id) => presets.find((p) => p.id === id))
        .filter(Boolean);
      if (matched.length) preset = pick(matched);
      this.backgroundPresetId = preset.id;

      const pal = palettes[preset.palette] || Object.values(palettes)[0];
      const paletteHexes = (pal?.colors || [[139, 92, 246], [34, 211, 238], [236, 72, 153], [251, 191, 36]]).map(rgbToHex);

      arch.elements.forEach((spec, i) => {
        const node = this.addVisualNode(spec.type, {
          color: paletteHexes[i % paletteHexes.length],
          accent: paletteHexes[(i + 1) % paletteHexes.length],
          style: spec.style || 'glow',
          opacity: Number((0.84 + Math.random() * 0.16).toFixed(2)),
          intensity: Number((0.95 + Math.random() * 0.55).toFixed(2)),
          defaultTarget: spec.target,
          text: spec.text || undefined,
        });
        this.connect(spec.source, node.id, spec.target, Number((0.95 + Math.random() * 0.35).toFixed(2)));
      });

      // Add 1 to 2 cross-dimension harmonic links for richer motion
      const extraSources = ['pitch', 'centroid', 'spread', 'energy', 'transient'];
      const extraTargets = ['hue', 'glow', 'lift', 'flash'];
      for (let i = 0; i < 2; i++) {
        const node = pick(this.nodes);
        if (node) this.connect(pick(extraSources), node.id, pick(extraTargets), 0.85);
      }

      this.selectedNodeId = this.nodes[0]?.id || null;
      this.selectedConnId = null;
      this.dirty = true;
      return {
        archetypeName,
        nodes: this.nodes.length,
        connections: this.connections.length,
        presetId: this.backgroundPresetId,
      };
    }

    this.backgroundPresetId = preset.id;
    const pal = palettes[preset.palette] || Object.values(palettes)[0];
    const paletteHexes = (pal?.colors || [[139, 92, 246], [34, 211, 238], [236, 72, 153], [251, 191, 36]]).map(rgbToHex);

    const visualPool = COMPONENT_TYPES.filter((c) => c.group !== 'ui');
    const shuffledVisuals = [...visualPool].sort(() => Math.random() - 0.5);
    const count = 4 + Math.floor(Math.random() * 2);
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
    return {
      archetypeName,
      nodes: this.nodes.length,
      connections: this.connections.length,
      presetId: this.backgroundPresetId,
    };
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

  /**
   * Serializes the entire Patch Canvas into a compact URL-safe Base64 string
   * so creators can share and remix patches via a single link.
   */
  serializeToHash() {
    const payload = {
      v: 1,
      p: this.backgroundPresetId,
      n: this.nodes.map((n) => ({
        t: n.type,
        c: n.color,
        a: n.accent,
        o: n.opacity,
        i: n.intensity,
        s: n.style,
        d: n.defaultTarget,
        tx: n.text || '',
      })),
      l: this.connections
        .map((c) => {
          const idx = this.nodes.findIndex((n) => n.id === c.nodeId);
          return idx >= 0 ? [c.sourceId, idx, c.target, c.weight] : null;
        })
        .filter(Boolean),
    };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /**
   * Restores a Patch Canvas from a URL-safe Base64 string produced by serializeToHash().
   */
  deserializeFromHash(encoded) {
    if (!encoded || typeof encoded !== 'string') return false;
    try {
      const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
      const bin = atob(padded);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      if (!payload || !Array.isArray(payload.n) || !payload.n.length) return false;

      this.clear();
      this.backgroundPresetId = payload.p || 'cosmic-nebula';
      const createdNodes = payload.n.map((item) =>
        this.addVisualNode(item.t, {
          color: item.c,
          accent: item.a,
          opacity: item.o,
          intensity: item.i,
          style: item.s,
          defaultTarget: item.d,
          text: item.tx,
        })
      );
      if (Array.isArray(payload.l)) {
        for (const link of payload.l) {
          const [srcId, idx, tgt, wt] = link;
          const targetNode = createdNodes[idx];
          if (targetNode) this.connect(srcId, targetNode.id, tgt, wt ?? 1.0);
        }
      }
      this.selectedNodeId = createdNodes[0]?.id || null;
      this.userCustomized = true;
      this.dirty = true;
      return true;
    } catch (_) {
      return false;
    }
  }
}

/* =========================================================================
   SLASH COMMAND PARSER & EXECUTOR FOR PATCH CANVAS
   ========================================================================= */
const SOURCE_ALIASES = {
  beat: 'beat', tempo: 'beat', bpm: 'beat',
  pitch: 'pitch', note: 'pitch',
  mid: 'mid', melody: 'mid', vocal: 'mid', vocals: 'mid',
  bass: 'bass', groove: 'bass', bassline: 'bass',
  energy: 'energy', dynamics: 'energy', loudness: 'energy', rms: 'energy',
  sub: 'subBass', subbass: 'subBass', kick: 'subBass',
  transient: 'transient', transients: 'transient', attack: 'transient', snare: 'transient', drum: 'transient',
  high: 'high', treble: 'high', presence: 'high', air: 'high', hihat: 'high',
  centroid: 'centroid', brilliance: 'centroid', bright: 'centroid', brightness: 'centroid',
  spread: 'spread', harmonic: 'spread', harmonics: 'spread', chord: 'spread',
};

const ELEMENT_ALIASES = {
  radial: 'radial_ring', ring: 'radial_ring', radial_ring: 'radial_ring',
  bars: 'bars', spectrum: 'bars',
  wave: 'waveform', waveform: 'waveform', ribbon: 'waveform',
  orb: 'orb',
  particles: 'particles', particle: 'particles', field: 'particles',
  vinyl: 'vinyl_disc', disc: 'vinyl_disc', album: 'vinyl_disc', vinyl_disc: 'vinyl_disc',
  aura: 'fluid_aura', fluid: 'fluid_aura', fluid_aura: 'fluid_aura',
  neural: 'neural_mesh', mesh: 'neural_mesh', neural_mesh: 'neural_mesh',
  prism: 'prism_halo', halo: 'prism_halo', prism_halo: 'prism_halo',
  shockwave: 'shockwave_ring', pulse: 'shockwave_ring', shockwave_ring: 'shockwave_ring',
  kinetic: 'kinetic_text', kinetic_text: 'kinetic_text',
  chrome: 'chrome_ribbon', chrome_ribbon: 'chrome_ribbon', liquid: 'chrome_ribbon',
  orbital: 'orbital_constellation', stars: 'orbital_constellation', constellation: 'orbital_constellation', orbital_constellation: 'orbital_constellation',
  title: 'title_card', title_card: 'title_card',
  progress: 'progress_bar', progress_bar: 'progress_bar',
  watermark: 'custom_text', text: 'custom_text', custom_text: 'custom_text',
};

const TARGET_ALIASES = {
  scale: 'scale', pulse: 'scale',
  glow: 'glow', bloom: 'glow',
  spin: 'spin', rotate: 'spin', rotation: 'spin',
  flash: 'flash', opacity: 'flash', fade: 'flash',
  lift: 'lift', float: 'lift',
  hue: 'hue', color: 'hue', chroma: 'hue', chromatic: 'hue',
};

export const SLASH_COMMAND_HINTS = [
  { cmd: '/connect kick aura scale', desc: 'Wire Sub-Bass & Kick to Fluid Aura (Scale Pulse)' },
  { cmd: '/connect pitch halo hue', desc: 'Wire Pitch & Note to Prism Halo (Chromatic Shift)' },
  { cmd: '/connect beat shockwave scale', desc: 'Wire Tempo & Beat to Beat Pulse (Scale Pulse)' },
  { cmd: '/connect vocals wave glow', desc: 'Wire Melody & Vocals to Wave Ribbon (Glow Surge)' },
  { cmd: '/connect treble particles lift', desc: 'Wire Presence & Treble to Particle Field (Vertical Float)' },
  { cmd: '/connect bass vinyl spin', desc: 'Wire Groove & Bassline to Album Vinyl (Rotation Spin)' },
  { cmd: '/connect mid chrome glow', desc: 'Wire Melody & Vocals to Chrome Ribbon (Glow Surge)' },
  { cmd: '/connect pitch orbital spin', desc: 'Wire Pitch & Note to Orbital Stars (Rotation Spin)' },
  { cmd: '/add orbital', desc: 'Add Orbital Stars visual element to the canvas' },
  { cmd: '/share', desc: 'Copy a shareable URL for your current Patch Canvas' },
  { cmd: '/mic', desc: 'Toggle Live Microphone VJ Stage Mode' },
  { cmd: '/automap', desc: 'Run Smart Auto-Map for the loaded song and compile' },
  { cmd: '/surprise', desc: 'Generate a curated Surprise Patch archetype and compile' },
  { cmd: '/compile', desc: 'Compile current patch into the live visualization' },
  { cmd: '/fullscreen', desc: 'Toggle distraction-free Fullscreen Patch Canvas' },
  { cmd: '/disconnect all', desc: 'Remove all patch cables while keeping elements' },
];

export function executeSlashCommand(rawInput, graph, actions = {}) {
  const cleaned = String(rawInput || '').trim();
  if (!cleaned) return { ok: false, message: 'Type a slash command such as /connect kick aura scale' };
  const normalized = cleaned.startsWith('/') ? cleaned.slice(1).trim() : cleaned;
  const parts = normalized.split(/\s+/).filter(Boolean);
  const verb = (parts[0] || '').toLowerCase();

  if (verb === 'connect' || verb === 'wire' || verb === 'link' || verb === 'map') {
    const srcKey = (parts[1] || '').toLowerCase();
    const elemKey = (parts[2] || '').toLowerCase();
    const tgtKey = (parts[3] || '').toLowerCase();

    const sourceId = SOURCE_ALIASES[srcKey] || MUSICAL_CONSTITUENTS.find((m) => m.id.toLowerCase() === srcKey)?.id;
    const elemType = ELEMENT_ALIASES[elemKey] || COMPONENT_TYPES.find((c) => c.type.toLowerCase() === elemKey)?.type;
    const targetId = TARGET_ALIASES[tgtKey] || null;

    if (!sourceId) {
      return { ok: false, message: `Unknown musical component "${parts[1] || ''}". Try kick, beat, pitch, vocals, bass, treble, or transient.` };
    }
    if (!elemType) {
      return { ok: false, message: `Unknown visual element "${parts[2] || ''}". Try aura, ring, bars, wave, orb, particles, vinyl, neural, halo, or shockwave.` };
    }

    let node = graph.nodes.find((n) => n.type === elemType);
    if (!node) {
      node = graph.addVisualNode(elemType, { defaultTarget: targetId || 'scale' });
    }
    graph.connect(sourceId, node.id, targetId || node.defaultTarget || 'scale');
    graph.userCustomized = true;
    actions.onCompile?.();
    const srcObj = MUSICAL_CONSTITUENTS.find((m) => m.id === sourceId);
    return { ok: true, message: `Connected ${srcObj?.name || sourceId} to ${node.name} (${targetId || node.defaultTarget})` };
  }

  if (verb === 'add') {
    const elemKey = (parts[1] || '').toLowerCase();
    const elemType = ELEMENT_ALIASES[elemKey] || COMPONENT_TYPES.find((c) => c.type.toLowerCase() === elemKey)?.type;
    if (!elemType) {
      return { ok: false, message: `Unknown visual element "${parts[1] || ''}". Try /add aura, /add vinyl, /add neural, or /add bars.` };
    }
    const node = graph.addVisualNode(elemType);
    graph.userCustomized = true;
    actions.onRender?.();
    return { ok: true, message: `Added ${node.name} to the canvas` };
  }

  if (verb === 'disconnect' || verb === 'unwire' || verb === 'unlink') {
    const arg = (parts[1] || 'all').toLowerCase();
    if (arg === 'all') {
      graph.connections = [];
      graph.dirty = true;
      actions.onCompile?.();
      return { ok: true, message: 'Removed all patch cables' };
    }
    const sourceId = SOURCE_ALIASES[arg];
    const elemType = ELEMENT_ALIASES[arg];
    const before = graph.connections.length;
    graph.connections = graph.connections.filter((c) => {
      if (sourceId && c.sourceId === sourceId) return false;
      if (elemType) {
        const node = graph.nodes.find((n) => n.id === c.nodeId);
        if (node && node.type === elemType) return false;
      }
      return true;
    });
    const removed = before - graph.connections.length;
    graph.dirty = true;
    actions.onCompile?.();
    return { ok: true, message: removed > 0 ? `Removed ${removed} connection(s)` : 'No matching connections found' };
  }

  if (verb === 'automap' || verb === 'auto') {
    actions.onAutoMap?.();
    return { ok: true, message: 'Applied Smart Auto-Map and compiled' };
  }

  if (verb === 'surprise' || verb === 'random' || verb === 'shuffle') {
    actions.onRandomize?.();
    return { ok: true, message: 'Generated Surprise Patch and compiled' };
  }

  if (verb === 'compile' || verb === 'build' || verb === 'run') {
    actions.onCompile?.();
    return { ok: true, message: 'Compiled visualization' };
  }

  if (verb === 'fullscreen' || verb === 'fs') {
    actions.onFullscreen?.();
    return { ok: true, message: 'Toggled Fullscreen Patch Canvas' };
  }

  if (verb === 'zoom') {
    const pct = Number(parts[1]);
    if (Number.isFinite(pct) && pct >= 60 && pct <= 150) {
      actions.onZoom?.(pct / 100);
      return { ok: true, message: `Canvas zoom set to ${Math.round(pct)}%` };
    }
    return { ok: false, message: 'Use /zoom 60 to /zoom 150' };
  }

  if (verb === 'reset') {
    actions.onResetView?.();
    return { ok: true, message: 'Reset canvas zoom and scroll' };
  }

  if (verb === 'share') {
    actions.onShare?.();
    return { ok: true, message: 'Copied shareable Patch link to clipboard' };
  }

  if (verb === 'mic' || verb === 'vj' || verb === 'live') {
    actions.onLiveMic?.();
    return { ok: true, message: 'Toggled Live Microphone VJ Mode' };
  }

  return { ok: false, message: `Unknown command "/${verb}". Try /connect, /add, /share, /mic, /automap, /surprise, /compile, or /fullscreen.` };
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
    this.onShare = null;
    this.onLiveMic = null;
    this.onToast = onToast || (() => {});

    this.armedSourceId = null;
    this.dragWire = null;
    this.lastTelemetryTs = 0;
    this.zoom = 1.0;
    this.isFullscreen = false;
    this._panState = null;

    this._meterFills = new Map();
    this._meterValues = new Map();
    this._cablePaths = new Map();

    this._bindEvents();
  }

  setZoom(nextZoom) {
    this.zoom = Math.max(0.6, Math.min(1.5, Math.round(nextZoom * 100) / 100));
    if (this.el.stageEl) {
      this.el.stageEl.style.transform = `scale(${this.zoom})`;
    }
    if (this.el.zoomResetBtn) {
      this.el.zoomResetBtn.textContent = `${Math.round(this.zoom * 100)}%`;
    }
    this._syncStageSizer();
    requestAnimationFrame(() => this.drawCables());
  }

  _syncStageSizer() {
    const { sizerEl, stageEl } = this.el;
    if (!sizerEl || !stageEl) return;
    const natW = stageEl.offsetWidth || 680;
    const natH = stageEl.offsetHeight || 720;
    sizerEl.style.width = `${Math.ceil(natW * this.zoom)}px`;
    sizerEl.style.height = `${Math.ceil(natH * this.zoom)}px`;
  }

  toggleFullscreen(forceState = null) {
    const pane = this.el.paneEl;
    if (!pane) return;
    this.isFullscreen = forceState === null ? !this.isFullscreen : Boolean(forceState);
    pane.classList.toggle('patch-fullscreen', this.isFullscreen);
    if (this.el.fullscreenBtn) {
      this.el.fullscreenBtn.innerHTML = this.isFullscreen
        ? `${iconSvg('exitFullscreen')}<span>Exit</span>`
        : `${iconSvg('fullscreen')}<span>Fullscreen</span>`;
      this.el.fullscreenBtn.classList.toggle('active-toggle', this.isFullscreen);
    }
    requestAnimationFrame(() => {
      this._syncStageSizer();
      this.drawCables();
    });
  }

  _bindEvents() {
    const {
      autoMapBtn,
      randomPatchBtn,
      sharePatchBtn,
      clearPatchBtn,
      compilePatchBtn,
      addNodeBtn,
      addNodeMenu,
      svgLayer,
      boardEl,
      stageEl,
      zoomInBtn,
      zoomOutBtn,
      zoomResetBtn,
      fullscreenBtn,
      slashInput,
      slashMenu,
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
    sharePatchBtn?.addEventListener('click', () => this.onShare?.());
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

    // Populate Add Visual Element picker menu with bespoke icons
    if (addNodeMenu) {
      addNodeMenu.innerHTML = '';
      for (const spec of COMPONENT_TYPES) {
        const btn = document.createElement('button');
        btn.className = 'patch-picker-item';
        btn.innerHTML = `<span class="patch-picker-icon">${iconSvg(spec.type)}</span><span>${spec.name}</span>`;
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

    // Canvas Zoom, Fullscreen, and Drag-to-Pan Navigation
    zoomInBtn?.addEventListener('click', () => this.setZoom(this.zoom + 0.1));
    zoomOutBtn?.addEventListener('click', () => this.setZoom(this.zoom - 0.1));
    zoomResetBtn?.addEventListener('click', () => {
      this.setZoom(1.0);
      if (boardEl) {
        boardEl.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      }
    });
    fullscreenBtn?.addEventListener('click', () => this.toggleFullscreen());

    // Slash Command Bar inside Patch Canvas ('/' shortcut anywhere)
    const runSlash = (val) => {
      const result = executeSlashCommand(val, this.graph, {
        onCompile: () => this.onCompile(),
        onAutoMap: () => this.onAutoMap(),
        onRandomize: () => this.onRandomize(),
        onRender: () => this.render(),
        onFullscreen: () => this.toggleFullscreen(),
        onZoom: (z) => this.setZoom(z),
        onResetView: () => {
          this.setZoom(1.0);
          boardEl?.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        },
        onShare: () => this.onShare?.(),
        onLiveMic: () => this.onLiveMic?.(),
      });
      if (slashInput) slashInput.value = '';
      slashMenu?.classList.add('hidden');
      this.onToast(result.message, 2600);
    };

    const renderSlashSuggestions = (query = '') => {
      if (!slashMenu) return;
      const q = query.trim().toLowerCase();
      const matches = SLASH_COMMAND_HINTS.filter(
        (h) => !q || h.cmd.toLowerCase().includes(q) || h.desc.toLowerCase().includes(q)
      ).slice(0, 7);
      if (!matches.length) {
        slashMenu.classList.add('hidden');
        return;
      }
      slashMenu.innerHTML = '';
      for (const item of matches) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slash-item';
        btn.innerHTML = `<code>${item.cmd}</code><span>${item.desc}</span>`;
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault();
          runSlash(item.cmd);
        });
        slashMenu.appendChild(btn);
      }
      slashMenu.classList.remove('hidden');
    };

    if (slashInput) {
      slashInput.addEventListener('focus', () => renderSlashSuggestions(slashInput.value));
      slashInput.addEventListener('input', () => renderSlashSuggestions(slashInput.value));
      slashInput.addEventListener('blur', () => setTimeout(() => slashMenu?.classList.add('hidden'), 140));
      slashInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          runSlash(slashInput.value);
        } else if (e.key === 'Escape') {
          slashInput.blur();
          slashMenu?.classList.add('hidden');
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isFullscreen) {
        this.toggleFullscreen(false);
        return;
      }
      if (e.key === '/' && slashInput) {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
          slashInput.focus();
          slashInput.value = '/';
          renderSlashSuggestions('/');
        }
      }
    });

    // ResizeObserver keeps SVG Bezier cables pixel-locked across any layout/font/fullscreen change
    if (typeof ResizeObserver !== 'undefined' && stageEl) {
      this._resizeObserver = new ResizeObserver(() => {
        this._syncStageSizer();
        this.drawCables();
      });
      this._resizeObserver.observe(stageEl);
    }

    // Pointer drag-to-connect live wire AND background drag-to-pan across the Patch Board
    if (boardEl) {
      boardEl.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.08 : -0.08;
          this.setZoom(this.zoom + delta);
        }
      }, { passive: false });

      boardEl.addEventListener('pointerdown', (e) => {
        if (this.dragWire) return;
        const onInteractive = e.target.closest?.('.patch-source-card, .patch-vnode-card, .patch-port, button, input, select, .patch-cable-line');
        if (onInteractive) return;
        this._panState = {
          startX: e.clientX,
          startY: e.clientY,
          scrollLeft: boardEl.scrollLeft,
          scrollTop: boardEl.scrollTop,
        };
        boardEl.classList.add('is-panning');
      });

      boardEl.addEventListener('pointermove', (e) => {
        if (this._panState) {
          const dx = e.clientX - this._panState.startX;
          const dy = e.clientY - this._panState.startY;
          boardEl.scrollLeft = this._panState.scrollLeft - dx;
          boardEl.scrollTop = this._panState.scrollTop - dy;
          return;
        }
        if (!this.dragWire || !stageEl) return;
        const stageRect = stageEl.getBoundingClientRect();
        this.dragWire.x2 = (e.clientX - stageRect.left) / this.zoom;
        this.dragWire.y2 = (e.clientY - stageRect.top) / this.zoom;
        this.drawCables();
      });

      window.addEventListener('pointerup', (e) => {
        if (this._panState) {
          this._panState = null;
          boardEl.classList.remove('is-panning');
        }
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

    // Recompute SVG Bezier cables and sizer on resize
    window.addEventListener('resize', () => {
      this._syncStageSizer();
      this.drawCables();
    });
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
    requestAnimationFrame(() => {
      this._syncStageSizer();
      this.drawCables();
    });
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
              <span class="patch-node-icon">${iconSvg(item.id)}</span>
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
          const stageRect = (this.el.stageEl || this.el.boardEl).getBoundingClientRect();
          const portRect = portBtn.getBoundingClientRect();
          this.dragWire = {
            sourceId: item.id,
            color: item.color,
            x1: (portRect.left + portRect.width / 2 - stageRect.left) / this.zoom,
            y1: (portRect.top + portRect.height / 2 - stageRect.top) / this.zoom,
            x2: (e.clientX - stageRect.left) / this.zoom,
            y2: (e.clientY - stageRect.top) / this.zoom,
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
            <span class="patch-node-icon">${iconSvg(node.type)}</span>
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
    if (this.el.subNodeTitle) this.el.subNodeTitle.innerHTML = `<span class="inline-icon">${iconSvg(node.type)}</span> ${node.name} Sub-Config`;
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
    const stage = this.el.stageEl || this.el.boardEl;
    if (!svg || !stage) return;

    const stageRect = stage.getBoundingClientRect();
    if (stageRect.width === 0 || stageRect.height === 0) return;
    const natW = stage.offsetWidth || Math.round(stageRect.width / this.zoom);
    const natH = stage.offsetHeight || Math.round(stageRect.height / this.zoom);
    svg.setAttribute('viewBox', `0 0 ${natW} ${natH}`);
    svg.innerHTML = '';
    this._cablePaths.clear();

    const makeCurve = (x1, y1, x2, y2) => {
      const dx = Math.max(48, Math.abs(x2 - x1) * 0.48);
      return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
    };

    for (const conn of this.graph.connections) {
      const outPort = stage.querySelector(`[data-port-out="${conn.sourceId}"]`);
      const inPort = stage.querySelector(`[data-port-in="${conn.nodeId}"]`);
      if (!outPort || !inPort) continue;

      const r1 = outPort.getBoundingClientRect();
      const r2 = inPort.getBoundingClientRect();
      const x1 = (r1.left + r1.width / 2 - stageRect.left) / this.zoom;
      const y1 = (r1.top + r1.height / 2 - stageRect.top) / this.zoom;
      const x2 = (r2.left + r2.width / 2 - stageRect.left) / this.zoom;
      const y2 = (r2.top + r2.height / 2 - stageRect.top) / this.zoom;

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
