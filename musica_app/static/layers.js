/**
 * MUSICA | Design layers
 * Every element is drawn in a box centred on (0,0) and is a pure function of the
 * audio sample, song time and a seed, so seeking and exporting always match.
 */

import { hexToRgb, isLight, mixHex, resolveColor } from './palettes.js';
import { BANDS } from './analysis.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

export const FONTS = {
  sans: { name: 'Instrument Sans', css: '"Instrument Sans", system-ui, sans-serif', weight: 600, tracking: -0.02 },
  serif: { name: 'Instrument Serif', css: '"Instrument Serif", Georgia, serif', weight: 400, tracking: -0.02 },
  italic: { name: 'Serif Italic', css: '"Instrument Serif", Georgia, serif', weight: 400, style: 'italic', tracking: -0.02 },
  syne: { name: 'Syne', css: 'Syne, system-ui, sans-serif', weight: 800, tracking: -0.03 },
  anton: { name: 'Anton', css: 'Anton, Impact, sans-serif', weight: 400, tracking: 0 },
  wide: { name: 'Unbounded', css: 'Unbounded, system-ui, sans-serif', weight: 700, tracking: -0.04 },
  mono: { name: 'JetBrains Mono', css: '"JetBrains Mono", ui-monospace, monospace', weight: 500, tracking: -0.02 },
};

export const fontString = (id, px) => {
  const f = FONTS[id] || FONTS.sans;
  return `${f.style || 'normal'} ${f.weight} ${px}px ${f.css}`;
};

let fontsPromise = null;
/** Canvas text silently falls back unless the faces are loaded first. */
export function loadFonts() {
  fontsPromise ||= Promise.all(Object.keys(FONTS).map((id) => document.fonts.load(fontString(id, 32)).catch(() => null)))
    .then(() => fitCache.clear());
  return fontsPromise;
}

export const BLENDS = [
  ['source-over', 'Normal'], ['screen', 'Screen'], ['lighter', 'Add'], ['overlay', 'Overlay'],
  ['multiply', 'Multiply'], ['difference', 'Difference'], ['soft-light', 'Soft light'],
];

export const LAYER_TARGETS = [
  { id: 'scale', name: 'Size' }, { id: 'glow', name: 'Glow' }, { id: 'spin', name: 'Spin' }, { id: 'flash', name: 'Opacity' },
  { id: 'lift', name: 'Lift' }, { id: 'sway', name: 'Sway' }, { id: 'hue', name: 'Hue' }, { id: 'shake', name: 'Shake' },
];

export const SCENE_TARGETS = [
  { id: 'zoom', name: 'Zoom' }, { id: 'warp', name: 'Speed' }, { id: 'glow', name: 'Bloom' }, { id: 'flash', name: 'Flash' },
  { id: 'hue', name: 'Hue' }, { id: 'spin', name: 'Rotation' }, { id: 'chroma', name: 'Aberration' },
];

const T = (type, name, group, box, styles, defaults = {}, extra = {}) => ({ type, name, group, box, styles, defaults, ...extra });
const bind = (source, target, amount = 0.6) => ({ source, target, amount, invert: false, smooth: 0.3 });

/** The element library. `styles` is [id, label]; the first is the default. */
export const LAYER_TYPES = [
  T('title_card', 'Track title', 'Text', [0.5, 0.8, 0.8, 0.12], [['stack', 'Stacked'], ['left', 'Left'], ['inline', 'One line'], ['plate', 'Plate']], { font: 'sans', color: 'fg', accent: 'fg' }, { text: 'auto' }),
  T('custom_text', 'Text', 'Text', [0.5, 0.12, 0.6, 0.06], [['plain', 'Plain'], ['outline', 'Outline'], ['pill', 'Pill'], ['spaced', 'Spaced caps']], { text: 'Your text', font: 'sans', color: 'fg' }, { text: true }),
  T('kinetic_text', 'Kinetic type', 'Text', [0.5, 0.5, 0.86, 0.22], [['pop', 'Pop'], ['wave', 'Wave'], ['echo', 'Echo'], ['stretch', 'Stretch'], ['repeat', 'Repeat']], { text: 'LOUDER', font: 'anton', color: 'fg', bindings: [bind('subBass', 'scale', 0.5)] }, { text: true }),
  T('lyrics', 'Lyrics', 'Text', [0.5, 0.6, 0.84, 0.3], [['single', 'One line'], ['stack', 'Karaoke'], ['words', 'Word by word']], { text: 'Paste your lyrics here\nOne line per row\nThen tap to sync', font: 'sans', color: 'fg', accent: 'c1' }, { text: 'lyrics' }),
  T('cover_card', 'Cover art', 'Media', [0.5, 0.42, 0.62, 0.35], [['rounded', 'Rounded'], ['square', 'Square'], ['circle', 'Circle'], ['float', 'Tilted']], { color: 'c1', accent: 'c2', bindings: [bind('subBass', 'scale', 0.18)] }, { media: true }),
  T('vinyl_disc', 'Vinyl', 'Media', [0.5, 0.42, 0.7, 0.4], [['classic', 'Classic'], ['color', 'Coloured'], ['sleeve', 'With sleeve']], { color: 'c1', accent: 'c2', bindings: [bind('energy', 'spin', 0.6)] }, { media: true }),
  T('image', 'Image', 'Media', [0.5, 0.2, 0.3, 0.17], [['contain', 'Fit'], ['cover', 'Fill'], ['circle', 'Circle']], {}, { media: 'own' }),
  T('glass', 'Glass panel', 'Media', [0.5, 0.8, 0.86, 0.18], [['glass', 'Glass'], ['solid', 'Solid'], ['frame', 'Frame'], ['fade', 'Fade']], { color: 'bg', accent: 'fg' }),
  T('bars', 'Spectrum bars', 'Spectrum', [0.5, 0.72, 0.8, 0.16], [['round', 'Rounded'], ['mirror', 'Mirrored'], ['blocks', 'Blocks'], ['area', 'Area'], ['dots', 'Dots']], { color: 'c1', accent: 'c2', detail: 0.45 }, { detail: 'Bars' }),
  T('radial_ring', 'Radial ring', 'Spectrum', [0.5, 0.44, 0.8, 0.46], [['bars', 'Bars'], ['line', 'Line'], ['dots', 'Dots'], ['petals', 'Petals']], { color: 'c1', accent: 'c2', detail: 0.55, bindings: [bind('subBass', 'scale', 0.25)] }, { detail: 'Spokes' }),
  T('waveform', 'Oscilloscope', 'Spectrum', [0.5, 0.5, 0.9, 0.16], [['line', 'Line'], ['ribbon', 'Ribbon'], ['multi', 'Layers']], { color: 'c1', accent: 'c2', detail: 0.5 }, { detail: 'Smoothing' }),
  T('track_wave', 'Song waveform', 'Spectrum', [0.5, 0.88, 0.8, 0.06], [['bars', 'Bars'], ['fill', 'Filled']], { color: 'fg', accent: 'c1', detail: 0.5 }, { detail: 'Bars' }),
  T('chrome_ribbon', 'Ribbon', 'Spectrum', [0.5, 0.52, 1, 0.26], [['silk', 'Silk'], ['wire', 'Wire']], { color: 'c1', accent: 'c2', detail: 0.5 }, { detail: 'Strands' }),
  T('progress_bar', 'Progress', 'Spectrum', [0.5, 0.9, 0.7, 0.03], [['line', 'Line'], ['time', 'With time'], ['ring', 'Ring']], { color: 'fg', accent: 'c1' }),
  T('orb', 'Orb', 'Shapes', [0.5, 0.44, 0.5, 0.28], [['sphere', 'Sphere'], ['ring', 'Eclipse'], ['soft', 'Soft']], { color: 'c1', accent: 'c2', bindings: [bind('subBass', 'scale', 0.5)] }),
  T('fluid_aura', 'Aura', 'Shapes', [0.5, 0.44, 0.86, 0.5], [['fill', 'Filled'], ['line', 'Outline']], { color: 'c1', accent: 'c3', detail: 0.4, bindings: [bind('bass', 'scale', 0.4)] }, { detail: 'Rings' }),
  T('shockwave_ring', 'Beat pulse', 'Shapes', [0.5, 0.44, 0.95, 0.54], [['ring', 'Rings'], ['burst', 'Burst'], ['square', 'Squares']], { color: 'c2', accent: 'c1' }),
  T('prism_halo', 'Prism', 'Shapes', [0.5, 0.44, 0.7, 0.4], [['prism', 'Prism'], ['star', 'Star'], ['hex', 'Hexagon']], { color: 'c1', accent: 'c2', detail: 0.45, bindings: [bind('beat', 'spin', 0.4)] }, { detail: 'Copies' }),
  T('particles', 'Particles', 'Shapes', [0.5, 0.5, 1, 1], [['dust', 'Dust'], ['bokeh', 'Bokeh'], ['snow', 'Fall'], ['sparks', 'Rise']], { color: 'c2', accent: 'c4', detail: 0.4 }, { detail: 'Amount' }),
  T('neural_mesh', 'Network', 'Shapes', [0.5, 0.45, 0.9, 0.5], [['net', 'Net'], ['sphere', 'Globe']], { color: 'c1', accent: 'c2', detail: 0.45 }, { detail: 'Nodes' }),
  T('orbital_constellation', 'Orbits', 'Shapes', [0.5, 0.44, 0.86, 0.5], [['orbit', 'Orbits'], ['atom', 'Atom']], { color: 'c1', accent: 'c2', detail: 0.45 }, { detail: 'Orbits' }),
];

export const LAYER_GROUPS = ['Text', 'Media', 'Spectrum', 'Shapes'];
const byType = new Map(LAYER_TYPES.map((t) => [t.type, t]));
export const layerType = (type) => byType.get(type) || null;

export function createLayer(type, over = {}) {
  const def = byType.get(type);
  if (!def) throw new Error(`Unknown layer type ${type}`);
  const [x, y, w, h] = def.box;
  const { bindings = [], ...rest } = def.defaults;
  return {
    id: over.id || `l${Math.random().toString(36).slice(2, 9)}`,
    type, name: def.name, x, y, w, h, rotation: 0, color: 'c1', accent: 'c2', opacity: 1, blend: 'source-over',
    style: def.styles[0][0], intensity: 1, detail: 0.5, shade: def.group === 'Text' ? 0.35 : 0, font: 'sans', text: '', align: 'center', image: '', hidden: false, locked: false,
    ...rest,
    ...over,
    bindings: (over.bindings || bindings).map((b) => ({ ...bind(b.source, b.target), ...b })),
  };
}

/* ------------------------------------------------------------------ helpers */

const rgbCache = new Map();
function rgba(hex, a) {
  let c = rgbCache.get(hex);
  if (!c) {
    if (rgbCache.size > 400) rgbCache.clear();
    c = hexToRgb(hex).join(',');
    rgbCache.set(hex, c);
  }
  return `rgba(${c},${clamp(a).toFixed(3)})`;
}

const rand = (i, seed) => {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function shiftHue(hex, deg) {
  if (!deg) return hex;
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a) * 0.57735;
  const k = (1 - c) / 3;
  const f = (x, y, z) => clamp(x * (c + k) + y * (k - s) + z * (k + s)) * 255;
  return `#${[f(r, g, b), f(g, b, r), f(b, r, g)].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

/** Band value at x (0..1) with interpolation. */
function band(s, x) {
  const p = clamp(x) * (BANDS - 1);
  const i = Math.floor(p);
  return lerp(s.bands[i], s.bands[Math.min(BANDS - 1, i + 1)], p - i);
}

/** Stroke with a soft halo built from wide translucent passes (far cheaper than shadowBlur). */
function glowStroke(g, path, color, width, glow = g.glow) {
  const { ctx } = g;
  if (glow > 0.02) {
    ctx.strokeStyle = rgba(color, 0.07 * glow);
    ctx.lineWidth = width + 26 * g.u * glow;
    ctx.stroke(path);
    ctx.strokeStyle = rgba(color, 0.16 * glow);
    ctx.lineWidth = width + 10 * g.u * glow;
    ctx.stroke(path);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

function halo(g, x, y, r, color, a) {
  const { ctx } = g;
  if (r <= 0 || a <= 0.003) return;
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(color, a));
  gr.addColorStop(0.4, rgba(color, a * 0.32));
  gr.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gr;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function smoothPath(points, closed) {
  const p = new Path2D();
  const n = points.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (closed) {
    const s = mid(points[n - 1], points[0]);
    p.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) {
      const m = mid(points[i], points[(i + 1) % n]);
      p.quadraticCurveTo(points[i][0], points[i][1], m[0], m[1]);
    }
    p.closePath();
  } else {
    p.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const m = mid(points[i], points[i + 1]);
      p.quadraticCurveTo(points[i][0], points[i][1], m[0], m[1]);
    }
    p.lineTo(points[n - 1][0], points[n - 1][1]);
  }
  return p;
}

const fitCache = new Map();
function wrap(ctx, words, maxW) {
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > maxW) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  lines.push(line);
  return lines;
}

/** Largest size (and wrapping) at which `text` fits a w x h box. */
function fit(g, text, font, w, h, { max = Infinity, lineHeight = 1.06, multiline = true } = {}) {
  const key = `${font}|${text}|${Math.round(w)}|${Math.round(h)}|${Math.round(max)}|${multiline}`;
  const hit = fitCache.get(key);
  if (hit) return hit;
  const { ctx } = g;
  ctx.save();
  const rows = text.split('\n');
  let lo = 4;
  let hi = Math.min(max, h);
  let best = { size: lo, lines: rows };
  setSpacing(ctx, font, 0);
  for (let i = 0; i < 13; i++) {
    const size = (lo + hi) / 2;
    ctx.font = fontString(font, size);
    setSpacing(ctx, font, size);
    const lines = multiline ? rows.flatMap((r) => wrap(ctx, r.split(/\s+/), w)) : rows;
    const wide = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (wide <= w && lines.length * size * lineHeight <= h * 1.02) {
      best = { size, lines };
      lo = size;
    } else hi = size;
  }
  ctx.restore();
  if (fitCache.size > 600) fitCache.clear();
  fitCache.set(key, best);
  return best;
}

function setSpacing(ctx, font, size, em = (FONTS[font] || FONTS.sans).tracking) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(em * size).toFixed(2)}px`;
}

function setFont(ctx, font, size, em) {
  ctx.font = fontString(font, size);
  setSpacing(ctx, font, size, em);
}

function drawLines(g, lines, font, size, x, y0, color, { lineHeight = 1.06, stroke = 0 } = {}) {
  const { ctx } = g;
  setFont(ctx, font, size);
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => {
    const y = y0 + (i - (lines.length - 1) / 2) * size * lineHeight + size * 0.03;
    if (g.glow > 0.05 && !stroke) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = rgba(g.acc, 0.1 * g.glow);
      ctx.lineWidth = size * 0.34 * g.glow;
      ctx.strokeText(l, x, y);
      ctx.lineWidth = size * 0.14 * g.glow;
      ctx.strokeText(l, x, y);
    }
    if (stroke) {
      const o = outlineBitmap(l, font, size, color, stroke);
      const w = o.width / o.k;
      const left = ctx.textAlign === 'left' ? x - o.pad : ctx.textAlign === 'right' ? x - w + o.pad : x - w / 2;
      ctx.drawImage(o.canvas, left, y - o.height / o.k / 2, w, o.height / o.k);
    } else {
      ctx.fillStyle = color;
      ctx.fillText(l, x, y);
    }
  });
}

/** Outer-only outline. Variable fonts have overlapping contours, so a plain stroke shows seams. */
const outlineCache = new Map();
function outlineBitmap(text, font, size, color, stroke) {
  const key = `${text}|${font}|${size.toFixed(1)}|${color}|${stroke.toFixed(1)}`;
  const hit = outlineCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');
  setFont(c, font, size);
  const pad = Math.ceil(size * 0.2 + stroke * 2);
  const width = Math.ceil(c.measureText(text).width) + pad * 2;
  const height = Math.ceil(size * 1.5 + stroke * 4);
  const k = Math.min(1.5, 4000 / width);
  canvas.width = Math.ceil(width * k);
  canvas.height = Math.ceil(height * k);
  c.scale(k, k);
  setFont(c, font, size);
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = color;
  c.lineWidth = stroke * 2;
  c.strokeText(text, pad, height / 2);
  c.globalCompositeOperation = 'destination-out';
  c.fillText(text, pad, height / 2);
  if (outlineCache.size > 60) outlineCache.clear();
  const o = { canvas, k, pad, width: canvas.width, height: canvas.height };
  outlineCache.set(key, o);
  return o;
}

const alignX = (g) => {
  g.ctx.textAlign = g.L.align === 'left' ? 'left' : g.L.align === 'right' ? 'right' : 'center';
  return g.L.align === 'left' ? -g.w / 2 : g.L.align === 'right' ? g.w / 2 : 0;
};

function rr(x, y, w, h, r) {
  const p = new Path2D();
  p.roundRect(x, y, w, h, Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)));
  return p;
}

function softShadow(g, x, y, w, h, r, strength = 0.4) {
  const { ctx, u } = g;
  for (let i = 6; i > 0; i--) {
    const e = i * i * 1.5 * u;
    ctx.fillStyle = `rgba(0,0,0,${(strength / 9).toFixed(3)})`;
    ctx.fill(rr(x - e * 0.55, y - e * 0.2, w + e * 1.1, h + e * 1.15, r + e));
  }
}

function coverImage(ctx, img, x, y, w, h) {
  const iw = img.width;
  const ih = img.height;
  const s = Math.max(w / iw, h / ih);
  ctx.drawImage(img, (iw - w / s) / 2, (ih - h / s) / 2, w / s, h / s, x, y, w, h);
}

/** Generated cover used until artwork is added. */
function placeholderArt(g, x, y, s) {
  const { ctx } = g;
  const gr = ctx.createLinearGradient(x, y, x + s, y + s);
  gr.addColorStop(0, g.col);
  gr.addColorStop(1, mixHex(g.acc, g.pal.bg, 0.35));
  ctx.fillStyle = gr;
  ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = Math.max(1, s * 0.006);
  for (let i = 1; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(x + s * 0.72, y + s * 0.68, s * 0.085 * i, 0, TAU);
    ctx.stroke();
  }
}

const mmss = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;

/* ------------------------------------------------------------------- lyrics */

const lyricCache = new Map();
/** Accepts LRC timestamps or plain lines (spread evenly over the song). */
export function parseLyrics(text, duration = 180) {
  const key = `${duration.toFixed(1)}|${text}`;
  const hit = lyricCache.get(key);
  if (hit) return hit;
  const out = [];
  let timed = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
    const line = raw.replace(/\[[^\]]*\]/g, '').trim();
    if (stamps.length) {
      timed = true;
      for (const m of stamps) out.push({ t: Number(m[1]) * 60 + Number(m[2].replace(':', '.')), text: line });
    } else if (line) out.push({ t: null, text: line });
  }
  if (timed) {
    const kept = out.filter((l) => l.t !== null).sort((a, b) => a.t - b.t);
    out.length = 0;
    out.push(...kept);
  } else out.forEach((l, i) => { l.t = duration * (0.03 + (0.94 * i) / Math.max(1, out.length)); });
  if (lyricCache.size > 24) lyricCache.clear();
  const res = { lines: out, timed };
  lyricCache.set(key, res);
  return res;
}

/* ---------------------------------------------------------------- renderers */

const DRAW = {
  title_card(g) {
    const { ctx, L, w, h, meta } = g;
    const title = L.text || meta.title || 'Untitled';
    const artist = meta.artist || '';
    const style = L.style;
    if (style === 'plate') {
      ctx.fillStyle = rgba(g.pal.bg, 0.72);
      ctx.fill(rr(-w / 2, -h / 2, w, h, h * 0.24));
      ctx.strokeStyle = rgba(g.col, 0.16);
      ctx.lineWidth = Math.max(1, g.u * 1.5);
      ctx.stroke(rr(-w / 2, -h / 2, w, h, h * 0.24));
    }
    if (style === 'inline') {
      const line = artist ? `${title}  —  ${artist}` : title;
      const f = fit(g, line, L.font, w, h * 0.8, { multiline: false });
      drawLines(g, f.lines, L.font, f.size, alignX(g), 0, g.col);
      return;
    }
    const left = style === 'left';
    const pad = style === 'plate' ? h * 0.18 : 0;
    const x = left ? -w / 2 : alignX({ ...g, w: w - pad * 2 });
    if (left) ctx.textAlign = 'left';
    const th = artist ? h * 0.64 : h;
    const f = fit(g, title, L.font, w - pad * 2, (th - pad), { max: h * 0.62 });
    drawLines(g, f.lines, L.font, f.size, x, artist ? -h / 2 + pad * 0.7 + (th - pad) / 2 : 0, g.col);
    if (artist) {
      const a = fit(g, artist, 'sans', w - pad * 2, h * 0.3, { multiline: false, max: Math.min(h * 0.25, f.size * 0.62) });
      ctx.globalAlpha *= 0.72;
      drawLines(g, a.lines, 'sans', a.size, x, -h / 2 + th + h * 0.16 - pad * 0.45, g.acc);
    }
  },

  custom_text(g) {
    const { ctx, L, w, h } = g;
    const text = L.style === 'spaced' ? (L.text || '').toUpperCase() : L.text || '';
    if (!text.trim()) return;
    if (L.style === 'spaced') {
      const chars = Math.max(6, text.length);
      const size = Math.min(h * 0.7, (w / chars) * 1.18);
      setFont(ctx, L.font, size, 0.22);
      ctx.textBaseline = 'middle';
      const x = alignX(g);
      ctx.fillStyle = g.col;
      ctx.fillText(text, x + (L.align === 'center' ? size * 0.11 : 0), 0);
      return;
    }
    const pill = L.style === 'pill';
    const f = fit(g, text, L.font, pill ? w - h * 0.8 : w, pill ? h * 0.52 : h);
    if (pill) {
      setFont(ctx, L.font, f.size);
      const pw = Math.min(w, Math.max(...f.lines.map((l) => ctx.measureText(l).width)) + h * 0.9);
      ctx.fillStyle = g.col;
      ctx.fill(rr(-pw / 2, -h / 2, pw, h, h / 2));
      ctx.textAlign = 'center';
      const [r, gg, b] = hexToRgb(g.col);
      drawLines({ ...g, glow: 0 }, f.lines, L.font, f.size, 0, 0, r * 0.3 + gg * 0.59 + b * 0.11 > 140 ? '#0a0a0b' : '#ffffff');
      return;
    }
    drawLines(g, f.lines, L.font, f.size, alignX(g), 0, g.col, { stroke: L.style === 'outline' ? Math.max(1, f.size * 0.025) : 0 });
  },

  kinetic_text(g) {
    const { ctx, L, w, h, s } = g;
    const text = (L.text || g.meta.title || '').trim();
    if (!text) return;
    const k = L.intensity;
    if (L.style === 'repeat') {
      const f = fit(g, text, L.font, w, h / 3, { multiline: false });
      const lh = f.size * 0.94;
      const rows = Math.max(1, Math.ceil(h / lh / 2));
      const roll = (s.beatCount + s.beatPhase * 0.25) % 1;
      for (let i = -rows; i <= rows; i++) {
        const v = band(s, 0.05 + Math.abs(i) * 0.12);
        const main = i === 0;
        if (Math.abs((i + roll * 0) * lh) > h / 2) continue;
        ctx.textAlign = 'center';
        ctx.save();
        ctx.globalAlpha *= main ? 1 : 0.25 + 0.6 * v;
        drawLines(main ? g : { ...g, glow: 0 }, f.lines, L.font, f.size, i * v * 14 * g.u * k, i * lh, main ? g.col : g.acc, { stroke: main ? 0 : Math.max(1, f.size * 0.018) });
        ctx.restore();
      }
      return;
    }
    const f = fit(g, text, L.font, w, h);
    if (L.style === 'echo') {
      ctx.textAlign = 'center';
      for (let i = 6; i > 0; i--) {
        const v = band(s, 0.04 + i * 0.1);
        ctx.save();
        ctx.globalAlpha *= (1 - i / 7) * (0.2 + v * 0.7);
        const sc = 1 + i * 0.045 * (0.35 + v) * k;
        ctx.scale(sc, sc);
        drawLines({ ...g, glow: 0 }, f.lines, L.font, f.size, 0, 0, i % 2 ? g.acc : g.col, { stroke: Math.max(1, f.size * 0.014) });
        ctx.restore();
      }
      drawLines(g, f.lines, L.font, f.size, 0, 0, g.col);
      return;
    }
    setFont(ctx, L.font, f.size);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let idx = 0;
    const total = text.replace(/\s/g, '').length || 1;
    f.lines.forEach((line, li) => {
      const full = ctx.measureText(line).width;
      const y = (li - (f.lines.length - 1) / 2) * f.size * 1.02 + f.size * 0.03;
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === ' ') continue;
        const x0 = ctx.measureText(line.slice(0, c)).width - full / 2;
        const cw = ctx.measureText(ch).width;
        const q = idx / total;
        const v = band(s, 0.03 + q * 0.72);
        idx++;
        ctx.save();
        ctx.translate(x0 + cw / 2, y);
        if (L.style === 'wave') ctx.translate(0, Math.sin(g.t * 3.2 - q * 7) * f.size * 0.09 * k * (0.35 + s.energy) - v * f.size * 0.14 * k);
        else if (L.style === 'stretch') {
          ctx.translate(0, f.size * 0.36);
          ctx.scale(1, 1 + v * 0.75 * k);
          ctx.translate(0, -f.size * 0.36);
        } else {
          const p = s.beat * clamp(1 - Math.abs(((s.beatCount * 0.37) % 1) - q) * 1.6);
          const z = 1 + (v * 0.16 + p * 0.22) * k;
          ctx.scale(z, z);
          ctx.rotate((rand(idx, 3 + (s.beatCount % 8)) - 0.5) * 0.16 * p * k);
        }
        if (g.glow > 0.05) {
          ctx.strokeStyle = rgba(g.acc, 0.12 * g.glow);
          ctx.lineJoin = 'round';
          ctx.lineWidth = f.size * 0.22 * g.glow;
          ctx.strokeText(ch, -cw / 2, 0);
        }
        ctx.fillStyle = v > 0.72 ? mixHex(g.col, g.acc, clamp((v - 0.72) * 3)) : g.col;
        ctx.fillText(ch, -cw / 2, 0);
        ctx.restore();
      }
    });
  },

  lyrics(g) {
    const { ctx, L, w, h, s } = g;
    const { lines } = parseLyrics(L.text || '', s.duration || 180);
    if (!lines.length) return;
    let i = -1;
    while (i + 1 < lines.length && lines[i + 1].t <= g.t) i++;
    const cur = Math.max(0, i);
    const start = lines[cur].t;
    const end = lines[cur + 1]?.t ?? start + 6;
    const age = i < 0 ? (s.idle ? 1 : -1) : g.t - start;
    const x = alignX(g);
    if (L.style === 'stack') {
      const rows = [-1, 0, 1, 2];
      const slide = i < 0 ? 0 : 1 - Math.pow(1 - clamp(age / 0.32), 3);
      const rowH = h / 3.4;
      for (const r of rows) {
        const line = lines[cur + r];
        if (!line?.text) continue;
        const on = r === 0 && i >= 0;
        const y = (r - 0.5) * rowH + (1 - slide) * rowH;
        const f = fit(g, line.text, L.font, w, rowH * 0.86, { max: rowH * 0.52 });
        ctx.save();
        ctx.globalAlpha *= on ? 0.4 + 0.6 * slide : r < 0 ? 0.28 * (1 - 0.3 * slide) : r === 1 ? 0.4 : 0.2 * slide;
        drawLines(on ? g : { ...g, glow: 0 }, f.lines, L.font, f.size, x, y, on ? g.acc : g.col);
        ctx.restore();
      }
      return;
    }
    if (i < 0 && !s.idle) return;
    const text = lines[cur].text;
    if (!text) return;
    const f = fit(g, text, L.font, w, h, { max: h * 0.42 });
    const out = clamp((end - g.t) / 0.22);
    if (L.style === 'words') {
      const words = text.split(/\s+/);
      const span = Math.min((end - start) * 0.75, words.length * 0.42);
      setFont(ctx, L.font, f.size);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      let n = 0;
      f.lines.forEach((line, li) => {
        const full = ctx.measureText(line).width;
        let cx = L.align === 'left' ? -w / 2 : L.align === 'right' ? w / 2 - full : -full / 2;
        const y = (li - (f.lines.length - 1) / 2) * f.size * 1.08;
        for (const word of line.split(' ')) {
          const p = clamp((age - (n / words.length) * span) / 0.18);
          const e = 1 - Math.pow(1 - p, 3);
          const ww = ctx.measureText(`${word} `).width;
          ctx.save();
          ctx.globalAlpha *= e * out;
          ctx.fillStyle = p < 1 ? g.acc : g.col;
          ctx.fillText(word, cx, y + (1 - e) * f.size * 0.3);
          ctx.restore();
          cx += ww;
          n++;
        }
      });
      return;
    }
    const e = 1 - Math.pow(1 - clamp(age / 0.35), 3);
    ctx.globalAlpha *= e * out;
    drawLines(g, f.lines, L.font, f.size, x, (1 - e) * f.size * 0.35, g.col);
  },

  cover_card(g) {
    const { ctx, L, w, h, s } = g;
    const z = Math.min(w, h);
    if (g.glow > 0.02) halo(g, 0, 0, z * 0.95, g.col, 0.5 * g.glow);
    if (L.style === 'float') ctx.transform(1, Math.sin(g.t * 0.5) * 0.05, Math.cos(g.t * 0.42) * 0.05, 1, 0, Math.sin(g.t * 0.8) * z * 0.015);
    const r = L.style === 'circle' ? z / 2 : L.style === 'square' ? 0 : z * 0.045;
    softShadow(g, -z / 2, -z / 2, z, z, r, 0.55);
    ctx.save();
    ctx.clip(rr(-z / 2, -z / 2, z, z, r));
    if (g.art) coverImage(ctx, g.art, -z / 2, -z / 2, z, z);
    else placeholderArt(g, -z / 2, -z / 2, z);
    if (L.style === 'float') {
      const sx = Math.sin(g.t * 0.5) * z;
      const gr = ctx.createLinearGradient(sx - z * 0.5, -z / 2, sx + z * 0.5, z / 2);
      gr.addColorStop(0.3, 'rgba(255,255,255,0)');
      gr.addColorStop(0.5, `rgba(255,255,255,${(0.12 + 0.12 * s.high).toFixed(3)})`);
      gr.addColorStop(0.7, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(-z / 2, -z / 2, z, z);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.14)';
    ctx.lineWidth = Math.max(1, g.u);
    ctx.stroke(rr(-z / 2, -z / 2, z, z, r));
  },

  vinyl_disc(g) {
    const { ctx, L, w, h } = g;
    const sleeve = L.style === 'sleeve';
    const r = (sleeve ? Math.min(w / 1.45, h) : Math.min(w, h)) / 2;
    const cx = sleeve ? r * 0.45 : 0;
    if (g.glow > 0.02) halo(g, cx, 0, r * 1.7, g.col, 0.45 * g.glow);
    ctx.save();
    ctx.translate(cx, 0);
    const base = L.style === 'color' ? mixHex(g.col, '#000000', 0.12) : '#0b0b0d';
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.lineWidth = Math.max(0.6, r * 0.0025);
    for (let i = 0; i < 26; i++) {
      const q = 0.42 + i * 0.0215;
      ctx.strokeStyle = i % 7 === 6 ? 'rgba(0,0,0,.5)' : `rgba(255,255,255,${(0.035 + 0.05 * band(g.s, i / 26)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * q, 0, TAU);
      ctx.stroke();
    }
    // Light catches the grooves in two fixed wedges while the label turns.
    if (ctx.createConicGradient) {
      const cg = ctx.createConicGradient(-0.9 - g.spin, 0, 0);
      const shine = L.style === 'color' ? 0.3 : 0.2;
      for (const [at, a] of [[0, 0], [0.07, shine], [0.14, 0], [0.5, 0], [0.57, shine * 0.8], [0.64, 0], [1, 0]]) cg.addColorStop(at, `rgba(255,255,255,${a})`);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.985, 0, TAU);
      ctx.fill();
    }
    const a = r * 0.37;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, a, 0, TAU);
    ctx.clip();
    if (g.art) coverImage(ctx, g.art, -a, -a, a * 2, a * 2);
    else placeholderArt(g, -a, -a, a * 2);
    ctx.restore();
    ctx.fillStyle = g.pal.bg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.028, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (sleeve) {
      ctx.rotate(-g.spin);
      const z = r * 1.98;
      softShadow(g, -r * 1.45, -z / 2, z, z, 0, 0.5);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-r * 1.45, -z / 2, z, z);
      ctx.clip();
      if (g.art) coverImage(ctx, g.art, -r * 1.45, -z / 2, z, z);
      else placeholderArt(g, -r * 1.45, -z / 2, z);
      ctx.restore();
    }
  },

  image(g) {
    const { ctx, L, w, h } = g;
    const img = g.image;
    if (!img) {
      ctx.strokeStyle = rgba(g.fg, 0.5);
      ctx.setLineDash([8 * g.u, 8 * g.u]);
      ctx.lineWidth = Math.max(1, 2 * g.u);
      ctx.stroke(rr(-w / 2, -h / 2, w, h, 14 * g.u));
      ctx.setLineDash([]);
      ctx.fillStyle = rgba(g.fg, 0.7);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      setFont(ctx, 'sans', Math.min(h * 0.18, w * 0.1));
      ctx.fillText('Choose an image', 0, 0);
      return;
    }
    if (L.style === 'contain') {
      const k = Math.min(w / img.width, h / img.height);
      ctx.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k);
      return;
    }
    const z = Math.min(w, h);
    ctx.save();
    ctx.clip(L.style === 'circle' ? rr(-z / 2, -z / 2, z, z, z / 2) : rr(-w / 2, -h / 2, w, h, 0));
    if (L.style === 'circle') coverImage(ctx, img, -z / 2, -z / 2, z, z);
    else coverImage(ctx, img, -w / 2, -h / 2, w, h);
    ctx.restore();
  },

  glass(g) {
    const { ctx, L, w, h } = g;
    const r = Math.min(w, h) * 0.12;
    const box = rr(-w / 2, -h / 2, w, h, r);
    if (L.style === 'fade') {
      const gr = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      gr.addColorStop(0, rgba(g.col, 0));
      gr.addColorStop(1, rgba(g.col, 0.92));
      ctx.fillStyle = gr;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      return;
    }
    if (L.style === 'solid') {
      ctx.fillStyle = g.col;
      ctx.fill(box);
      return;
    }
    if (L.style === 'glass') {
      // Frosting: redraw what is underneath from a tiny copy, clipped to the panel.
      const c = g.scratch(24, Math.max(2, Math.round((24 * h) / w)));
      const m = ctx.getTransform();
      const px = Math.hypot(m.a, m.b);
      const W = w * px;
      const H = h * px;
      c.ctx.globalCompositeOperation = 'copy';
      c.ctx.imageSmoothingQuality = 'high';
      c.ctx.drawImage(ctx.canvas, m.e - W / 2, m.f - H / 2, W, H, 0, 0, c.canvas.width, c.canvas.height);
      ctx.save();
      ctx.clip(box);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(c.canvas, -w / 2 - w * 0.03, -h / 2 - h * 0.03, w * 1.06, h * 1.06);
      ctx.restore();
      ctx.fillStyle = rgba(g.col, 0.32);
      ctx.fill(box);
    }
    const gr = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    gr.addColorStop(0, rgba(g.acc, 0.55));
    gr.addColorStop(0.5, rgba(g.acc, 0.12));
    gr.addColorStop(1, rgba(g.acc, 0.35));
    ctx.strokeStyle = gr;
    ctx.lineWidth = (L.style === 'frame' ? 4 : 1.6) * g.u;
    ctx.stroke(box);
  },

  bars(g) {
    const { ctx, L, w, h, s } = g;
    const k = L.intensity;
    const n = Math.round(lerp(12, 96, L.detail));
    const grad = ctx.createLinearGradient(0, h / 2, 0, -h / 2);
    grad.addColorStop(0, g.col);
    grad.addColorStop(1, g.acc);
    if (L.style === 'area') {
      const pts = Array.from({ length: n + 1 }, (_, i) => [-w / 2 + (w * i) / n, h / 2 - clamp(band(s, 0.02 + (0.94 * i) / n) * k, 0, 1.1) * h * 0.94]);
      const line = smoothPath(pts, false);
      const area = new Path2D(line);
      area.lineTo(w / 2, h / 2);
      area.lineTo(-w / 2, h / 2);
      area.closePath();
      const fill = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      fill.addColorStop(0, rgba(g.acc, 0.6));
      fill.addColorStop(1, rgba(g.col, 0.02));
      ctx.fillStyle = fill;
      ctx.fill(area);
      glowStroke(g, line, g.acc, 3 * g.u);
      return;
    }
    const step = w / n;
    const bw = step * (L.style === 'blocks' ? 0.8 : 0.6);
    const path = new Path2D();
    const mirror = L.style === 'mirror';
    for (let i = 0; i < n; i++) {
      const q = mirror ? Math.abs((i + 0.5) / n - 0.5) * 2 : (i + 0.5) / n;
      const v = clamp(band(s, 0.02 + 0.92 * q) * k, 0.012, 1.1);
      const x = -w / 2 + step * i + (step - bw) / 2;
      const H = Math.max(bw * 0.5, v * h);
      if (L.style === 'blocks') {
        const cell = Math.max(bw * 0.55, h / 18);
        const rows = Math.max(1, Math.round(H / cell));
        for (let r = 0; r < rows; r++) path.rect(x, h / 2 - (r + 1) * cell, bw, cell * 0.72);
      } else if (L.style === 'dots') {
        const cell = step;
        const rows = Math.max(1, Math.round(H / cell));
        for (let r = 0; r < rows; r++) {
          path.moveTo(x + bw, h / 2 - (r + 0.5) * cell);
          path.arc(x + bw / 2, h / 2 - (r + 0.5) * cell, bw / 2, 0, TAU);
        }
      } else if (mirror) path.roundRect(x, -H / 2, bw, H, bw / 2);
      else path.roundRect(x, h / 2 - H, bw, H, bw / 2);
    }
    if (g.glow > 0.02) {
      ctx.strokeStyle = rgba(g.col, 0.16 * g.glow);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 12 * g.u * g.glow;
      ctx.stroke(path);
    }
    ctx.fillStyle = mirror ? g.col : grad;
    ctx.fill(path);
  },

  radial_ring(g) {
    const { ctx, L, w, h, s } = g;
    const R = Math.min(w, h) / 2;
    const r0 = R * 0.56;
    const k = L.intensity;
    const n = Math.round(lerp(36, 180, L.detail));
    const at = (i) => band(s, 0.03 + 0.8 * (1 - Math.abs((i / n) * 2 - 1))) * k;
    const grad = ctx.createLinearGradient(-R, -R, R, R);
    grad.addColorStop(0, g.col);
    grad.addColorStop(1, g.acc);
    if (L.style === 'line' || L.style === 'petals') {
      const petals = L.style === 'petals';
      for (let ring = petals ? 3 : 1; ring >= 0; ring--) {
        const pts = Array.from({ length: n }, (_, i) => {
          const a = (i / n) * TAU + Math.PI / 2;
          const v = at(i);
          const q = petals ? r0 * (1 - ring * 0.17) + v * (R - r0) * (0.9 - ring * 0.1) * (0.6 + 0.4 * Math.sin(a * 6)) : r0 - ring * R * 0.05 + (ring ? -v * 0.3 : v) * (R - r0);
          return [Math.cos(a) * q, Math.sin(a) * q];
        });
        const p = smoothPath(pts, true);
        if (petals) {
          ctx.fillStyle = rgba(ring % 2 ? g.acc : g.col, 0.14);
          ctx.fill(p);
        }
        glowStroke(ring ? { ...g, glow: 0 } : g, p, rgba(ring % 2 ? g.acc : g.col, ring ? 0.5 : 1), (ring ? 1.4 : 3) * g.u);
      }
      return;
    }
    const p = new Path2D();
    const lw = Math.max(1, ((TAU * r0) / n) * 0.52);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.PI / 2;
      const c = Math.cos(a);
      const q = Math.sin(a);
      const len = clamp(at(i), 0.02, 1.15) * (R - r0);
      if (L.style === 'dots') {
        for (let d = 0; d <= len; d += lw * 2.4) {
          p.moveTo(c * (r0 + d) + lw * 0.62, q * (r0 + d));
          p.arc(c * (r0 + d), q * (r0 + d), lw * 0.62, 0, TAU);
        }
      } else {
        p.moveTo(c * r0, q * r0);
        p.lineTo(c * (r0 + len), q * (r0 + len));
      }
    }
    if (L.style === 'dots') {
      ctx.fillStyle = grad;
      ctx.fill(p);
      return;
    }
    ctx.lineCap = 'round';
    if (g.glow > 0.02) {
      ctx.strokeStyle = rgba(g.col, 0.16 * g.glow);
      ctx.lineWidth = lw + 14 * g.u * g.glow;
      ctx.stroke(p);
    }
    ctx.strokeStyle = grad;
    ctx.lineWidth = lw;
    ctx.stroke(p);
  },

  waveform(g) {
    const { ctx, L, w, h, s } = g;
    const n = 128;
    const W = s.wave;
    const m = 1 + Math.round(L.detail * 7);
    const at = (i) => {
      let v = 0;
      const c = Math.round((i / n) * (W.length - 1));
      for (let j = -m; j <= m; j++) v += W[clamp(c + j, 0, W.length - 1)];
      return (v / (2 * m + 1)) * Math.pow(Math.sin((Math.PI * i) / n), 0.6) * L.intensity;
    };
    const vals = Array.from({ length: n + 1 }, (_, i) => at(i));
    const line = (amp, off = 0) => smoothPath(vals.map((v, i) => [-w / 2 + (w * i) / n, clamp(v * amp, -1, 1) * (h / 2) + off]), false);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (L.style === 'ribbon') {
      const p = new Path2D();
      vals.forEach((v, i) => p.lineTo(-w / 2 + (w * i) / n, (-Math.abs(v) * h) / 2 - g.u));
      for (let i = n; i >= 0; i--) p.lineTo(-w / 2 + (w * i) / n, (Math.abs(vals[i]) * h) / 2 + g.u);
      p.closePath();
      const gr = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      gr.addColorStop(0, g.col);
      gr.addColorStop(1, g.acc);
      ctx.fillStyle = gr;
      ctx.fill(p);
      return;
    }
    if (L.style === 'multi') {
      for (let i = 5; i > 0; i--) {
        ctx.strokeStyle = rgba(i % 2 ? g.acc : g.col, 0.12 + 0.1 * (5 - i));
        ctx.lineWidth = 2 * g.u;
        ctx.stroke(line((i % 2 ? -1 : 1) * (0.3 + i * 0.14)));
      }
    }
    glowStroke(g, line(1), g.col, 3.5 * g.u);
  },

  track_wave(g) {
    const { ctx, L, w, h, s } = g;
    const peaks = g.meta.peaks;
    const n = Math.round(lerp(32, 180, L.detail));
    const prog = s.duration ? s.time / s.duration : 0.35;
    const val = (i) => (peaks?.length ? Math.max(...[0, 0.33, 0.66].map((o) => peaks[Math.min(peaks.length - 1, Math.floor(((i + o) / n) * peaks.length))])) : 0.25 + 0.6 * rand(i, 2) * Math.sin((Math.PI * i) / n));
    if (L.style === 'fill') {
      const p = new Path2D();
      for (let i = 0; i <= n; i++) p.lineTo(-w / 2 + (w * i) / n, (-val(Math.min(n - 1, i)) * h) / 2);
      for (let i = n; i >= 0; i--) p.lineTo(-w / 2 + (w * i) / n, (val(Math.min(n - 1, i)) * h) / 2);
      ctx.fillStyle = rgba(g.col, 0.28);
      ctx.fill(p);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-w / 2, -h, w * prog, h * 2);
      ctx.clip();
      ctx.fillStyle = g.acc;
      ctx.fill(p);
      ctx.restore();
      return;
    }
    const step = w / n;
    const done = new Path2D();
    const todo = new Path2D();
    for (let i = 0; i < n; i++) {
      const near = clamp(1 - Math.abs(i / n - prog) * 26) * s.energy * 0.5;
      const H = Math.max(step * 0.6, clamp(val(i) * (1 + near)) * h);
      (i / n < prog ? done : todo).roundRect(-w / 2 + i * step + step * 0.2, -H / 2, step * 0.6, H, step * 0.3);
    }
    ctx.fillStyle = rgba(g.col, 0.3);
    ctx.fill(todo);
    ctx.fillStyle = g.acc;
    ctx.fill(done);
  },

  chrome_ribbon(g) {
    const { ctx, L, w, h, s } = g;
    const n = Math.round(lerp(8, 48, L.detail));
    ctx.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const q = k / (n - 1 || 1);
      const pts = [];
      for (let i = 0; i <= 36; i++) {
        const x = i / 36;
        const v = band(s, 0.03 + x * 0.6);
        const env = Math.pow(Math.sin(Math.PI * x), 0.45);
        const tw = Math.sin(x * 4.6 + g.t * 0.55 + g.seed) * 0.5 + Math.sin(x * 9 - g.t * 0.8) * 0.12;
        const width = Math.sin(x * 3.1 + g.t * 0.4 + 1);
        pts.push([-w / 2 + w * x, h * (tw * 0.55 + (q - 0.5) * (0.12 + 0.5 * width) - (v * L.intensity * 0.34 * (1 - Math.abs(q - 0.5))) * env)]);
      }
      const shine = Math.pow(Math.abs(Math.sin(q * 5 + g.t * 0.5)), 5);
      ctx.strokeStyle = rgba(mixHex(mixHex(g.col, g.acc, q), '#ffffff', shine * 0.7), L.style === 'wire' ? 0.75 : 0.3 + shine * 0.5);
      ctx.lineWidth = L.style === 'wire' ? 1.3 * g.u : (h / n) * 0.34 + 2 * g.u;
      ctx.stroke(smoothPath(pts, false));
    }
  },

  progress_bar(g) {
    const { ctx, L, w, h, s } = g;
    const prog = s.duration ? clamp(s.time / s.duration) : 0.35;
    if (L.style === 'ring') {
      const r = Math.min(w, h) / 2;
      const lw = Math.max(2 * g.u, r * 0.06);
      ctx.lineCap = 'round';
      ctx.lineWidth = lw;
      ctx.strokeStyle = rgba(g.col, 0.18);
      ctx.beginPath();
      ctx.arc(0, 0, r - lw, 0, TAU);
      ctx.stroke();
      const p = new Path2D();
      p.arc(0, 0, r - lw, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.002, prog));
      glowStroke(g, p, g.acc, lw);
      return;
    }
    const time = L.style === 'time';
    const bh = Math.max(2, Math.min(h * (time ? 0.14 : 0.3), 8 * g.u));
    const y = time ? -h * 0.3 : -bh / 2;
    ctx.fillStyle = rgba(g.col, 0.22);
    ctx.fill(rr(-w / 2, y, w, bh, bh));
    ctx.fillStyle = g.acc;
    ctx.fill(rr(-w / 2, y, Math.max(bh, w * prog), bh, bh));
    ctx.beginPath();
    ctx.arc(-w / 2 + Math.max(bh / 2, w * prog), y + bh / 2, bh * (1.15 + 0.5 * s.beat), 0, TAU);
    ctx.fill();
    if (time) {
      const size = h * 0.42;
      setFont(ctx, 'mono', size);
      ctx.fillStyle = rgba(g.col, 0.7);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(mmss(s.time), -w / 2, h * 0.24);
      ctx.textAlign = 'right';
      ctx.fillText(mmss(s.duration || 214), w / 2, h * 0.24);
    }
  },

  orb(g) {
    const { ctx, L, w, h, s } = g;
    const r = Math.min(w, h) * 0.36;
    halo(g, 0, 0, r * (2 + g.glow * 0.8), g.col, (0.28 + 0.4 * g.glow + 0.25 * s.bass) * L.intensity);
    if (L.style === 'soft') {
      halo(g, 0, 0, r * 1.3, g.acc, 0.85);
      return;
    }
    const gr = ctx.createRadialGradient(-r * 0.35, -r * 0.42, r * 0.05, 0, 0, r);
    if (L.style === 'ring') {
      gr.addColorStop(0, g.pal.bg);
      gr.addColorStop(1, g.pal.bg);
    } else {
      gr.addColorStop(0, mixHex(g.acc, '#ffffff', 0.55));
      gr.addColorStop(0.35, g.acc);
      gr.addColorStop(0.75, g.col);
      gr.addColorStop(1, mixHex(g.col, g.pal.bg, 0.55));
    }
    const p = new Path2D();
    p.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = gr;
    ctx.fill(p);
    glowStroke({ ...g, glow: L.style === 'ring' ? 1 + s.energy : 0.2 }, p, L.style === 'ring' ? mixHex(g.acc, '#ffffff', 0.4) : rgba(g.acc, 0.5), (L.style === 'ring' ? 3 : 1.2) * g.u);
  },

  fluid_aura(g) {
    const { ctx, L, w, h, s } = g;
    const R = Math.min(w, h) * 0.36;
    const rings = Math.round(lerp(2, 9, L.detail));
    for (let k = rings - 1; k >= 0; k--) {
      const q = k / rings;
      const pts = Array.from({ length: 64 }, (_, i) => {
        const a = (i / 64) * TAU;
        const v = band(s, 0.03 + 0.5 * Math.abs(Math.sin(a / 2 + q)));
        const wob = Math.sin(a * 3 + g.t * (0.7 + q) + g.seed) * 0.07 + Math.sin(a * 5 - g.t * 0.9 + k) * 0.045;
        const r = R * (0.62 + q * 0.62 + wob * (1 + s.energy) + v * 0.2 * L.intensity);
        return [Math.cos(a) * r, Math.sin(a) * r];
      });
      const p = smoothPath(pts, true);
      if (L.style === 'line') glowStroke({ ...g, glow: k ? 0 : g.glow }, p, rgba(mixHex(g.col, g.acc, q), 0.9 - q * 0.6), 2.4 * g.u);
      else {
        ctx.fillStyle = rgba(mixHex(g.col, g.acc, q), 0.1 + 0.42 * Math.pow(1 - q, 2) + 0.1 * g.glow);
        ctx.fill(p);
      }
    }
  },

  shockwave_ring(g) {
    const { ctx, L, w, h, s } = g;
    const R = Math.min(w, h) / 2;
    // Derived from beat phase, so it is identical at any seek position.
    for (let k = 0; k < 4; k++) {
      const age = (s.beatPhase + k) / 4;
      const e = 1 - Math.pow(1 - age, 2.2);
      const a = Math.pow(1 - age, 2) * (0.35 + 0.65 * clamp(s.energy * 1.3)) * L.intensity;
      const r = R * (0.12 + 0.86 * e);
      const p = new Path2D();
      if (L.style === 'square') {
        const t = (s.beatCount - k) * 0.12;
        for (let i = 0; i <= 4; i++) p.lineTo(Math.cos(t + (i * TAU) / 4) * r, Math.sin(t + (i * TAU) / 4) * r);
        p.closePath();
      } else if (L.style === 'burst') {
        for (let i = 0; i < 28; i++) {
          const an = (i / 28) * TAU + rand(s.beatCount - k, 5) * 2;
          const l = r * (0.72 + 0.12 * rand(i, 4));
          p.moveTo(Math.cos(an) * l, Math.sin(an) * l);
          p.lineTo(Math.cos(an) * r, Math.sin(an) * r);
        }
      } else p.arc(0, 0, r, 0, TAU);
      ctx.save();
      ctx.globalAlpha *= clamp(a);
      ctx.lineCap = 'round';
      glowStroke({ ...g, glow: k ? 0.3 : 0.4 + g.glow }, p, k % 2 ? g.acc : g.col, (1.5 + 7 * (1 - age)) * g.u);
      ctx.restore();
    }
  },

  prism_halo(g) {
    const { ctx, L, w, h, s } = g;
    const R = Math.min(w, h) / 2;
    const sides = L.style === 'hex' ? 6 : L.style === 'star' ? 5 : 3;
    const n = Math.round(lerp(2, 14, L.detail));
    ctx.lineJoin = 'round';
    for (let k = n - 1; k >= 0; k--) {
      const q = k / n;
      const v = band(s, 0.03 + q * 0.7);
      const r = R * (0.42 + q * 0.5 + v * 0.12 * L.intensity);
      const rot = -Math.PI / 2 + q * (0.5 + Math.sin(g.t * 0.35) * 0.7) + g.t * 0.05;
      const p = new Path2D();
      const m = L.style === 'star' ? sides * 2 : sides;
      for (let i = 0; i < m; i++) {
        const rad = L.style === 'star' && i % 2 ? r * 0.46 : r;
        p.lineTo(Math.cos(rot + (i / m) * TAU) * rad, Math.sin(rot + (i / m) * TAU) * rad);
      }
      p.closePath();
      if (!k) {
        ctx.fillStyle = rgba(g.col, 0.08 + 0.12 * s.energy);
        ctx.fill(p);
      }
      glowStroke({ ...g, glow: k ? 0 : 0.4 + g.glow }, p, rgba(mixHex(g.col, g.acc, q), (0.9 - q * 0.65) * (0.55 + 0.6 * v)), (k ? 1.6 : 3.4) * g.u);
    }
  },

  particles(g) {
    const { ctx, L, w, h, s } = g;
    const bokeh = L.style === 'bokeh';
    const n = Math.round(lerp(20, bokeh ? 70 : 340, L.detail));
    const dir = L.style === 'snow' ? 1 : L.style === 'sparks' ? -1 : -0.12;
    for (let i = 0; i < n; i++) {
      const a = rand(i, g.seed + 1);
      const b = rand(i, g.seed + 2);
      const c = rand(i, g.seed + 3);
      const sp = (0.02 + c * 0.05) * (L.style === 'sparks' ? 2.4 : 1);
      let y = b + g.t * sp * dir;
      y -= Math.floor(y);
      let x = a + Math.sin(g.t * (0.2 + c * 0.4) + i) * 0.025;
      x -= Math.floor(x);
      const v = band(s, 0.05 + c * 0.85);
      const edge = Math.min(1, Math.min(y, 1 - y) * 8);
      const tw = 0.55 + 0.45 * Math.sin(g.t * (1 + c * 3) + i * 2.4);
      const px = (x - 0.5) * w;
      const py = (y - 0.5) * h;
      const color = c > 0.7 ? g.acc : g.col;
      if (bokeh) {
        const r = (14 + 70 * b * b) * g.u * (1 + v * 0.35 * L.intensity);
        ctx.fillStyle = rgba(color, (0.05 + 0.12 * tw * (0.4 + v)) * edge);
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = rgba(color, (0.08 + 0.2 * v) * edge);
        ctx.lineWidth = g.u;
        ctx.stroke();
      } else {
        const r = (1.2 + 3.4 * Math.pow(b, 3)) * g.u * (1 + v * 1.6 * L.intensity);
        ctx.fillStyle = rgba(color, (0.2 + 0.8 * tw * (0.3 + v)) * edge);
        ctx.beginPath();
        if (L.style === 'sparks') ctx.ellipse(px, py, r * 0.6, r * (1.6 + v * 3), 0, 0, TAU);
        else ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
      }
    }
  },

  neural_mesh(g) {
    const { ctx, L, w, h, s } = g;
    const n = Math.round(lerp(18, 90, L.detail));
    const globe = L.style === 'sphere';
    const R = Math.min(w, h) / 2;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const v = band(s, 0.05 + 0.8 * rand(i, 9));
      if (globe) {
        const y = 1 - (2 * (i + 0.5)) / n;
        const r = Math.sqrt(1 - y * y);
        const a = i * 2.39996 + g.t * 0.25;
        const z = Math.sin(a) * r;
        const k = R * (0.8 + v * 0.22 * L.intensity) * (0.82 + z * 0.18);
        pts.push([Math.cos(a) * r * k, y * k, v, 0.35 + 0.65 * (z * 0.5 + 0.5)]);
      } else {
        const x = rand(i, g.seed + 11) + Math.sin(g.t * (0.15 + 0.2 * rand(i, 5)) + i) * 0.06;
        const y = rand(i, g.seed + 12) + Math.cos(g.t * (0.13 + 0.2 * rand(i, 6)) + i * 1.7) * 0.06;
        pts.push([(x - 0.5) * w * 0.92, (y - 0.5) * h * 0.92, v, 1]);
      }
    }
    const reach = (globe ? R * 0.62 : Math.sqrt((w * h) / n) * 1.55) * (0.85 + 0.3 * s.energy);
    ctx.lineWidth = 1.4 * g.u;
    const buckets = [new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d > reach) continue;
        const b = buckets[Math.min(2, Math.floor((d / reach) * 3))];
        b.moveTo(pts[i][0], pts[i][1]);
        b.lineTo(pts[j][0], pts[j][1]);
      }
    }
    buckets.forEach((b, i) => {
      ctx.strokeStyle = rgba(g.col, (0.55 - i * 0.17) * (0.5 + 0.6 * s.energy));
      ctx.stroke(b);
    });
    for (const [x, y, v, a] of pts) {
      const r = (2 + 6 * v * L.intensity) * g.u;
      ctx.fillStyle = rgba(v > 0.5 ? g.acc : g.col, a);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  },

  orbital_constellation(g) {
    const { ctx, L, w, h, s } = g;
    const R = Math.min(w, h) / 2;
    const n = Math.round(lerp(3, 10, L.detail));
    halo(g, 0, 0, R * 0.4, g.acc, 0.35 + 0.5 * s.bass);
    ctx.fillStyle = mixHex(g.acc, '#ffffff', 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, R * (0.045 + 0.03 * s.subBass), 0, TAU);
    ctx.fill();
    for (let k = 0; k < n; k++) {
      const q = (k + 1) / n;
      const v = band(s, 0.04 + q * 0.7);
      ctx.save();
      let rx = R * (L.style === 'atom' ? 0.95 : 0.22 + 0.74 * q);
      let ry = rx * (L.style === 'atom' ? 0.3 : 0.42);
      ctx.rotate(L.style === 'atom' ? (k / n) * Math.PI : -0.35);
      ctx.strokeStyle = rgba(g.col, 0.16 + 0.4 * v);
      ctx.lineWidth = (1 + v * 2) * g.u;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.stroke();
      const sats = L.style === 'atom' ? 1 : 1 + (k % 3);
      for (let j = 0; j < sats; j++) {
        const a0 = g.t * (0.9 - q * 0.55) * (k % 2 ? -1 : 1) + rand(k * 5 + j, 7) * TAU;
        for (let tr = 7; tr >= 0; tr--) {
          const a = a0 - tr * 0.05 * (k % 2 ? -1 : 1);
          ctx.fillStyle = rgba(tr ? g.col : mixHex(g.acc, '#ffffff', 0.4), tr ? 0.32 * (1 - tr / 8) : 1);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * rx, Math.sin(a) * ry, (tr ? 3 - tr * 0.25 : 5 + 9 * v * L.intensity) * g.u, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  },
};

/** Smooth every binding and sum them per target. `state` persists across frames. */
export function readBindings(bindings, sample, state, dt) {
  const out = {};
  bindings.forEach((b, i) => {
    let v = clamp(sample[b.source] ?? 0, 0, 1.25);
    if (b.invert) v = 1 - Math.min(1, v);
    const key = `${i}${b.source}${b.target}`;
    const prev = state[key];
    if (prev !== undefined && dt > 0) {
      const tau = 0.012 + b.smooth * b.smooth * 1.2;
      const k = v > prev ? 1 - Math.exp(-dt / (tau * 0.35)) : 1 - Math.exp(-dt / tau);
      v = prev + (v - prev) * k;
    }
    state[key] = v;
    out[b.target] = (out[b.target] || 0) + v * b.amount;
  });
  return out;
}

/**
 * Draw all layers.
 * @param {object} env { sample, dt, palette, meta, images(id), artwork, seed, state: Map, scratch }
 */
export function drawLayers(ctx, W, H, layers, env) {
  const { sample: s, palette } = env;
  const u = Math.min(W, H) / 1080;
  const fg = isLight(palette) ? '#111111' : '#ffffff';
  for (const L of layers) {
    if (L.hidden || L.opacity <= 0) continue;
    const draw = DRAW[L.type];
    if (!draw) continue;
    let st = env.state.get(L.id);
    if (!st) env.state.set(L.id, st = { spin: 0, b: {} });
    const m = readBindings(L.bindings, s, st.b, env.dt);
    st.spin = (st.spin + (m.spin || 0) * 2.6 * env.dt) % (TAU * 100);
    const flash = L.bindings.filter((b) => b.target === 'flash').reduce((a, b) => a + b.amount, 0);
    const opacity = L.opacity * (flash ? clamp(1 - flash + (m.flash || 0)) : 1);
    if (opacity < 0.004) continue;
    const jig = (m.shake || 0) * 26 * u;
    const f = Math.floor(s.time * 30);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = L.blend;
    ctx.translate(
      L.x * W + Math.sin(s.time * 2.3 + L.x * 9) * (m.sway || 0) * 0.09 * W + (rand(f, 1) - 0.5) * jig,
      L.y * H - (m.lift || 0) * 0.12 * H + (rand(f, 2) - 0.5) * jig,
    );
    ctx.rotate((L.rotation * Math.PI) / 180 + st.spin);
    const z = 1 + (m.scale || 0) * 0.42;
    ctx.scale(z, z);
    const hue = (m.hue || 0) * 150;
    if (L.shade > 0.01) {
      // Legibility shade: a soft patch of background colour behind the text.
      const w = L.w * W;
      const h = L.h * H;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.scale(1, (h * 1.25) / (w * 0.85));
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.85);
      gr.addColorStop(0, rgba(palette.bg, L.shade));
      gr.addColorStop(0.45, rgba(palette.bg, L.shade * 0.6));
      gr.addColorStop(1, rgba(palette.bg, 0));
      ctx.fillStyle = gr;
      ctx.fillRect(-w, -w, w * 2, w * 2);
      ctx.restore();
    }
    try {
      draw({
        ctx, L, s, u, fg, w: L.w * W, h: L.h * H, t: s.time, seed: env.seed % 1000, spin: st.spin,
        glow: clamp((m.glow || 0) * 1.4, 0, 2), pal: palette, meta: env.meta, art: env.artwork, image: L.image ? env.images(L.image) : null,
        col: shiftHue(resolveColor(L.color, palette), hue), acc: shiftHue(resolveColor(L.accent, palette), hue), scratch: env.scratch,
      });
    } finally {
      ctx.restore();
    }
  }
}
