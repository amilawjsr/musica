/**
 * MUSICA | Project document
 * One plain object describes the whole design. The canvas, patch view, inspector,
 * generator and exporter all read and write this object; nothing is "compiled".
 */

import { SCENES, sceneById } from './scenes.js';
import { PALETTES } from './palettes.js';
import { PRESETS } from './presets.js';
import { BLENDS, FONTS, LAYER_TARGETS, SCENE_TARGETS, createLayer, layerType } from './layers.js';
import { SOURCES } from './analysis.js';

export const PROJECT_VERSION = 5;

export const FORMATS = [
  { id: 'tiktok', name: 'Vertical', hint: 'TikTok, Reels, Shorts, Stories', ratio: '9:16', w: 9, h: 16 },
  { id: 'facebook_portrait', name: 'Portrait', hint: 'Instagram and Facebook feed', ratio: '4:5', w: 4, h: 5 },
  { id: 'instagram_square', name: 'Square', hint: 'Feed posts, Spotify Canvas art', ratio: '1:1', w: 1, h: 1 },
  { id: 'youtube', name: 'Landscape', hint: 'YouTube, X, LinkedIn', ratio: '16:9', w: 16, h: 9 },
  { id: 'cinema', name: 'Ultrawide', hint: 'Stage screens, cinema', ratio: '21:9', w: 21, h: 9 },
];
export const formatById = (id) => FORMATS.find((f) => f.id === id) || FORMATS[0];

export const DEFAULT_POST = {
  bloom: 0.35, trail: 0, chroma: 0.05, vignette: 0.35, grain: 0.18, exposure: 1, contrast: 1.04, saturation: 1, hue: 0,
};
const POST_RANGE = {
  bloom: [0, 1], trail: [0, 1], chroma: [0, 1], vignette: [0, 1], grain: [0, 1], exposure: [0.4, 1.8], contrast: [0.6, 1.6], saturation: [0, 2], hue: [-180, 180],
};

export const DEFAULT_SCENE_BINDINGS = [
  { source: 'subBass', target: 'zoom', amount: 0.25, invert: false, smooth: 0.25 },
  { source: 'energy', target: 'warp', amount: 0.4, invert: false, smooth: 0.6 },
];

export function sceneRef(id, over = {}) {
  const def = sceneById(id);
  return { id, values: def ? [...def.values] : [0.5, 0.5, 0.5, 0.5], speed: 1, zoom: 1, rotate: 0, x: 0, y: 0, symmetry: 0, dim: 0, seed: 7, ...over };
}

export function defaultProject() {
  return {
    v: PROJECT_VERSION,
    name: 'Untitled',
    format: 'tiktok',
    seed: 7,
    gain: 1,
    scene: sceneRef('silk'),
    palette: { id: 'ember' },
    post: { ...DEFAULT_POST, bloom: 0.25 },
    bindings: DEFAULT_SCENE_BINDINGS.map((b) => ({ ...b })),
    layers: [createLayer('title_card', { id: 'title' })],
    cues: [],
    crossfade: 0.8,
    nodes: {},
    frames: {},
    meta: { title: '', artist: '' },
    artwork: '',
    assets: {},
  };
}

export const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

/* ---------------------------------------------------------------- sanitising */

const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const str = (v, max, d = '') => (typeof v === 'string' ? v.slice(0, max) : d);
const HEX = /^#[0-9a-f]{6}$/i;
const color = (v, d) => (['c1', 'c2', 'c3', 'c4', 'fg', 'bg'].includes(v) || HEX.test(v) ? v : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const SOURCE_IDS = SOURCES.map((s) => s.id);
const DATA_IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i;
const SAFE_ID = /^[a-z0-9_-]{1,40}$/i;

function cleanBindings(list, targets) {
  const ids = targets.map((t) => t.id);
  return (Array.isArray(list) ? list : []).slice(0, 24)
    .filter((b) => b && SOURCE_IDS.includes(b.source) && ids.includes(b.target))
    .map((b) => ({ source: b.source, target: b.target, amount: num(b.amount, 0, 1.5, 0.6), invert: b.invert === true, smooth: num(b.smooth, 0, 1, 0.3) }));
}

export const isClassic = (id) => typeof id === 'string' && id.startsWith('classic:');
export const classicPreset = (id) => PRESETS.find((p) => p.id === String(id).slice(8)) || null;

function cleanScene(s) {
  const id = s && (sceneById(s.id) || (isClassic(s.id) && classicPreset(s.id))) ? s.id : 'silk';
  const base = sceneRef(id);
  const values = base.values.map((d, i) => num(s?.values?.[i], 0, 1, d));
  return {
    id, values,
    speed: num(s?.speed, 0, 3, 1), zoom: num(s?.zoom, 0.3, 3, 1), rotate: num(s?.rotate, -180, 180, 0),
    x: num(s?.x, -1.5, 1.5, 0), y: num(s?.y, -1.5, 1.5, 0), symmetry: Math.round(num(s?.symmetry, 0, 12, 0)),
    dim: num(s?.dim, 0, 1, 0), seed: Math.round(num(s?.seed, 0, 1e6, 7)),
  };
}

function cleanPalette(p) {
  if (p?.id === 'custom' && HEX.test(p.bg) && Array.isArray(p.colors) && p.colors.length === 4 && p.colors.every((c) => HEX.test(c))) {
    return { id: 'custom', bg: p.bg, colors: [...p.colors] };
  }
  return { id: Object.hasOwn(PALETTES, p?.id ?? '') ? p.id : 'ember' };
}

function cleanLayer(l, seen) {
  const def = layerType(l?.type);
  if (!def) return null;
  let id = SAFE_ID.test(l.id) ? l.id : '';
  if (!id || seen.has(id)) id = `l${Math.random().toString(36).slice(2, 9)}`;
  seen.add(id);
  const b = createLayer(def.type, { id, bindings: [] });
  return {
    ...b,
    name: str(l.name, 60, b.name),
    x: num(l.x, -1, 2, b.x), y: num(l.y, -1, 2, b.y), w: num(l.w, 0.01, 3, b.w), h: num(l.h, 0.005, 3, b.h),
    rotation: num(l.rotation, -360, 360, 0),
    color: color(l.color, b.color), accent: color(l.accent, b.accent),
    opacity: num(l.opacity, 0, 1, 1), intensity: num(l.intensity, 0, 3, 1), detail: num(l.detail, 0, 1, b.detail), shade: num(l.shade, 0, 1, b.shade),
    blend: oneOf(l.blend, BLENDS.map((x) => x[0]), 'source-over'),
    style: oneOf(l.style, def.styles.map((x) => x[0]), b.style),
    font: oneOf(l.font, Object.keys(FONTS), b.font),
    align: oneOf(l.align, ['left', 'center', 'right'], 'center'),
    text: str(l.text, 12000, b.text),
    image: SAFE_ID.test(l.image) ? l.image : '',
    hidden: l.hidden === true, locked: l.locked === true,
    bindings: cleanBindings(l.bindings, LAYER_TARGETS),
  };
}

/** Coerce untrusted data (files, links, storage) into a valid project. */
export function sanitizeProject(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Not a MUSICA project');
  const d = defaultProject();
  const seen = new Set();
  const post = {};
  for (const [k, [lo, hi]] of Object.entries(POST_RANGE)) post[k] = num(raw.post?.[k], lo, hi, d.post[k]);
  const assets = {};
  for (const [k, v] of Object.entries(raw.assets || {}).slice(0, 24)) {
    if (SAFE_ID.test(k) && typeof v === 'string' && v.length < 12e6 && DATA_IMAGE.test(v)) assets[k] = v;
  }
  const nodes = {};
  for (const [k, v] of Object.entries(raw.nodes || {}).slice(0, 80)) {
    if (SAFE_ID.test(k) && v) nodes[k] = { x: num(v.x, -20000, 20000, 0), y: num(v.y, -20000, 20000, 0) };
  }
  const frames = {};
  for (const f of FORMATS) {
    const saved = raw.frames?.[f.id];
    if (!saved || typeof saved !== 'object') continue;
    frames[f.id] = {};
    for (const [k, v] of Object.entries(saved).slice(0, 60)) {
      if (SAFE_ID.test(k) && v) frames[f.id][k] = { x: num(v.x, -1, 2, 0.5), y: num(v.y, -1, 2, 0.5), w: num(v.w, 0.01, 3, 0.5), h: num(v.h, 0.005, 3, 0.2) };
    }
  }
  return {
    v: PROJECT_VERSION,
    frames,
    name: str(raw.name, 80, d.name) || d.name,
    format: formatById(raw.format).id,
    seed: Math.round(num(raw.seed, 0, 1e9, d.seed)),
    gain: num(raw.gain, 0.2, 2.5, 1),
    scene: cleanScene(raw.scene),
    palette: cleanPalette(raw.palette),
    post,
    bindings: cleanBindings(raw.bindings, SCENE_TARGETS),
    layers: (Array.isArray(raw.layers) ? raw.layers : []).slice(0, 40).map((l) => cleanLayer(l, seen)).filter(Boolean),
    cues: (Array.isArray(raw.cues) ? raw.cues : []).slice(0, 60)
      .filter((c) => c && typeof c.t === 'number' && Number.isFinite(c.t) && c.t >= 0)
      .map((c) => ({ t: c.t, scene: cleanScene(c.scene), palette: cleanPalette(c.palette) })).sort((a, b) => a.t - b.t),
    crossfade: num(raw.crossfade, 0, 4, 0.8),
    nodes,
    meta: { title: str(raw.meta?.title, 160), artist: str(raw.meta?.artist, 160) },
    artwork: SAFE_ID.test(raw.artwork) && assets[raw.artwork] ? raw.artwork : '',
    assets,
  };
}

/* ------------------------------------------------------------------- history */

/** Observable project with undo. Rapid edits sharing a `key` collapse into one step. */
export class Store extends EventTarget {
  constructor(project) {
    super();
    this.project = project;
    this.selection = null;
    this.past = [];
    this.future = [];
    this._key = null;
    this._keyTime = 0;
  }

  /** Assets are immutable strings shared by reference, so snapshots stay small. */
  _snapshot() {
    const { assets, ...rest } = this.project;
    return { ...clone(rest), assets: { ...assets } };
  }

  /** @param {(p: object) => void} mutate @param {string|null} key coalescing key */
  commit(mutate, key = null) {
    const now = performance.now();
    if (!key || key !== this._key || now - this._keyTime > 900) {
      this.past.push(this._snapshot());
      if (this.past.length > 120) this.past.shift();
    }
    this._key = key;
    this._keyTime = now;
    this.future.length = 0;
    mutate(this.project);
    this._emit('commit');
  }

  replace(project) {
    this.commit(() => {});
    this.project = project;
    if (!project.layers.some((l) => l.id === this.selection)) this.selection = null;
    this._emit('replace');
  }

  _travel(from, to) {
    if (!from.length) return false;
    to.push(this._snapshot());
    this.project = from.pop();
    this._key = null;
    if (!this.project.layers.some((l) => l.id === this.selection)) this.selection = null;
    this._emit('history');
    return true;
  }

  undo() { return this._travel(this.past, this.future); }
  redo() { return this._travel(this.future, this.past); }
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }

  select(id) {
    if (id === this.selection) return;
    this.selection = id;
    this._key = null;
    this.dispatchEvent(new Event('select'));
  }

  get selected() { return this.project.layers.find((l) => l.id === this.selection) || null; }

  _emit(reason) {
    this.dispatchEvent(new CustomEvent('change', { detail: { reason } }));
  }
}

/* ----------------------------------------------------------- aspect adaption */

const overlaps = (a, b) => Math.abs(a.x - b.x) * 2 < (a.w + b.w) * 0.96 && Math.abs(a.y - b.y) * 2 < (a.h + b.h) * 0.96;
const isFull = (l) => l.w >= 0.97 && l.h >= 0.97;

/**
 * Re-place layers for a new frame. Sizes are kept relative to the short side, and
 * shrink only as far as needed to avoid collisions the original did not have.
 * Portrait stacks with artwork become a two-column layout on wide frames.
 */
export function adaptLayers(layers, from, to) {
  const a = formatById(from);
  const b = formatById(to);
  if (a.id === b.id) return layers;
  const A = { w: a.w / Math.min(a.w, a.h), h: a.h / Math.min(a.w, a.h) };
  const B = { w: b.w / Math.min(b.w, b.h), h: b.h / Math.min(b.w, b.h) };
  // Work in short-side units, so nothing is stretched.
  const abs = layers.map((l) => ({ x: l.x * A.w, y: l.y * A.h, w: l.w * A.w, h: l.h * A.h }));
  const out = (l, r) => ({ ...l, x: r.x / B.w, y: r.y / B.h, w: r.w / B.w, h: r.h / B.h });
  const idx = layers.map((_, i) => i).filter((i) => !isFull(layers[i]));

  const hero = idx.find((i) => ['cover_card', 'vinyl_disc'].includes(layers[i].type) && abs[i].h > 0.35);
  const below = hero === undefined ? [] : idx.filter((i) => i !== hero && abs[i].y > abs[hero].y + abs[hero].h * 0.42 && layers[i].type !== 'glass');
  if (A.w <= A.h && B.w / B.h > 1.2 && hero !== undefined && below.length) {
    const res = [...layers];
    const h = abs[hero];
    const k = Math.min(1.1, 0.72 / h.h, (B.w * 0.36) / h.w);
    const cx = B.w * 0.29;
    const col = { x: B.w * 0.71, w: B.w * 0.4 };
    const sorted = below.sort((i, j) => abs[i].y - abs[j].y);
    const scale = sorted.map((i) => Math.min(1.15, col.w / abs[i].w));
    const gap = 0.07;
    const total = sorted.reduce((n, i, j) => n + abs[i].h * scale[j], 0) + gap * (sorted.length - 1);
    const squeeze = Math.min(1, 0.84 / total);
    let y = (B.h - total * squeeze) / 2;
    sorted.forEach((i, j) => {
      const z = scale[j] * squeeze;
      res[i] = out(layers[i], { x: col.x, y: y + (abs[i].h * z) / 2, w: abs[i].w * z, h: abs[i].h * z });
      y += (abs[i].h * z) + gap * squeeze;
    });
    for (const i of idx) {
      if (below.includes(i)) continue;
      const l = abs[i];
      if (layers[i].type === 'glass') res[i] = out(layers[i], { x: B.w / 2, y: B.h / 2, w: B.w * 0.92, h: B.h * 0.88 });
      else if (i === hero || overlaps(l, h)) res[i] = out(layers[i], { x: cx + (l.x - h.x) * k, y: B.h / 2 + (l.y - h.y) * k, w: l.w * k, h: l.h * k });
      else res[i] = out(layers[i], { x: l.x / A.w * B.w, y: Math.max(l.h / 2 + 0.03, (l.y / A.h) * B.h), w: l.w, h: l.h });
    }
    return res;
  }

  const clear = [];
  idx.forEach((i, n) => idx.slice(n + 1).forEach((j) => { if (!overlaps(abs[i], abs[j])) clear.push([i, j]); }));
  let placed = abs;
  for (let z = 1; z >= 0.4; z -= 0.05) {
    placed = abs.map((r, i) => {
      const wide = layers[i].w >= 0.97;
      const k = Math.min(z, (B.h * 0.92) / r.h, wide ? 9 : (B.w * 0.94) / r.w);
      const w = wide ? layers[i].w * B.w : r.w * k;
      const h = r.h * k;
      const fit = (v, size, full) => (size > full * 0.95 ? full / 2 : Math.max(size / 2 + 0.03, Math.min(full - size / 2 - 0.03, v)));
      return { x: wide ? layers[i].x * B.w : fit(layers[i].x * B.w, w, B.w), y: fit(layers[i].y * B.h, h, B.h), w, h };
    });
    if (clear.every(([i, j]) => !overlaps(placed[i], placed[j]))) break;
  }
  return layers.map((l, i) => (isFull(l) ? { ...l } : out(l, placed[i])));
}

/** Change frame, remembering manual placement in each one. */
export function setFormat(project, format) {
  if (project.format === format) return;
  const box = ({ x, y, w, h }) => ({ x, y, w, h });
  project.frames[project.format] = Object.fromEntries(project.layers.map((l) => [l.id, box(l)]));
  const saved = project.frames[format];
  const adapted = adaptLayers(project.layers, project.format, format);
  project.layers = adapted.map((l) => (saved?.[l.id] ? { ...l, ...saved[l.id] } : l));
  project.format = format;
}

/* ------------------------------------------------------------------- sharing */

export function encodeShare(project) {
  const { assets, artwork, nodes, frames, ...rest } = project;
  const slim = { ...rest, layers: rest.layers.map(({ image, ...l }) => l) };
  const bytes = new TextEncoder().encode(JSON.stringify(slim, (k, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
}

export const decodeShare = (s) => sanitizeProject(decodeBase64Url(s));

/** Links made with the version 4 Patch Canvas (`?patch=`). */
export function decodeLegacyPatch(s) {
  const p = decodeBase64Url(s);
  if (!Array.isArray(p?.n)) throw new Error('Unrecognised link');
  return fromLegacy(p.p, p.n.map((n, i) => ({
    type: n.t, color: n.c, accent: n.a, opacity: n.o, intensity: n.i, text: n.tx,
    bindings: (p.l || []).filter((l) => l[1] === i).map((l) => ({ source: l[0], target: l[2], amount: num(l[3], 0, 2, 1) * 0.5 })),
  })));
}

export function fromLegacy(presetId, layers, name = 'Imported design', look = {}) {
  const preset = PRESETS.find((x) => x.id === presetId)
    || PRESETS.find((x) => x.engine === look.engine && x.palette === look.palette)
    || PRESETS.find((x) => x.engine === look.engine) || PRESETS[0];
  return sanitizeProject({
    ...defaultProject(),
    name,
    scene: sceneRef(`classic:${preset.id}`),
    palette: { id: look.palette || preset.palette },
    layers: layers.map((l) => ({
      ...l,
      style: undefined,
      bindings: l.bindings || (l.band && l.mapTarget ? [{ source: l.band, target: l.mapTarget, amount: 0.5 }] : []),
    })),
  });
}

/* --------------------------------------------------------------- persistence */

const DB = 'musica';
let dbPromise = null;
function db() {
  dbPromise ||= new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('kv');
      r.result.createObjectStore('designs', { keyPath: 'id' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return dbPromise;
}

async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => resolve(req?.result);
    t.onerror = t.onabort = () => reject(t.error);
  });
}

export const storage = {
  get: (k) => tx('kv', 'readonly', (s) => s.get(k)),
  set: (k, v) => tx('kv', 'readwrite', (s) => s.put(v, k)),
  del: (k) => tx('kv', 'readwrite', (s) => s.delete(k)),
  designs: () => tx('designs', 'readonly', (s) => s.getAll()),
  saveDesign: (d) => tx('designs', 'readwrite', (s) => s.put(d)),
  deleteDesign: (id) => tx('designs', 'readwrite', (s) => s.delete(id)),
};

/** Bring over designs saved by version 4 (kept in localStorage, left in place). */
export async function migrateLegacyDesigns() {
  if (localStorage.getItem('musica_v5_migrated')) return 0;
  let n = 0;
  try {
    const old = JSON.parse(localStorage.getItem('musica_custom_presets_v1') || '[]');
    for (const o of Array.isArray(old) ? old : []) {
      const project = fromLegacy(o.id, o.layers || [], str(o.name, 80, 'Saved design'), o);
      await storage.saveDesign({ id: `v4-${n}`, name: project.name, updated: Date.now(), project });
      n++;
    }
    localStorage.setItem('musica_v5_migrated', '1');
  } catch (_) { /* unreadable legacy data is ignored */ }
  return n;
}

/** Read an image file, downscaled so projects stay light. */
export async function imageToDataURL(file, max = 1600) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const alpha = /png|webp|gif|svg/.test(file.type);
  const url = c.toDataURL(alpha ? 'image/png' : 'image/jpeg', 0.9);
  return { url, canvas: c };
}

export { SCENES };
