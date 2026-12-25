/**
 * MUSICA | Generator
 * Turns the song profile, an optional written brief and three dials into complete
 * designs. It is a seeded rule system (no model, nothing leaves the device), so the
 * same seed always gives the same design.
 */

import { SCENES } from './scenes.js';
import { PALETTES, isLight } from './palettes.js';
import { createLayer } from './layers.js';
import { DEFAULT_POST, adaptLayers, clone, isClassic, sceneRef } from './project.js';
import { sceneById } from './scenes.js';

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + next() * (hi - lo);
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  /** Weighted choice; weights must be >= 0. */
  next.weighted = (list, weight) => {
    const w = list.map(weight);
    let r = next() * w.reduce((x, y) => x + y, 0);
    for (let i = 0; i < list.length; i++) {
      r -= w[i];
      if (r <= 0) return list[i];
    }
    return list[list.length - 1];
  };
  return next;
}

/** Everyday words mapped to the tags used by scenes and palettes. */
const LEXICON = {
  dark: ['dark'], moody: ['dark', 'dreamy'], night: ['dark', 'night'], black: ['mono', 'dark'], light: ['light'], bright: ['bright', 'light'], white: ['light', 'mono'],
  calm: ['calm'], chill: ['calm', 'warm'], soft: ['calm', 'dreamy'], ambient: ['calm', 'dreamy', 'space'], sleep: ['calm', 'dark'], relax: ['calm'], peaceful: ['calm', 'natural'],
  dream: ['dreamy'], dreamy: ['dreamy'], ethereal: ['dreamy', 'space'], romantic: ['warm', 'dreamy'], love: ['warm', 'dreamy'], sad: ['calm', 'cool', 'dark'], melancholy: ['cool', 'calm', 'dark'],
  happy: ['bright', 'playful'], fun: ['playful'], playful: ['playful'], summer: ['warm', 'bright'], beach: ['cool', 'bright'], sun: ['warm', 'bright'], sunset: ['warm', 'dreamy', 'vintage'],
  hard: ['intense'], intense: ['intense'], aggressive: ['intense', 'dark'], angry: ['intense', 'warm'], energetic: ['intense', 'bright'], hype: ['intense', 'club'], loud: ['intense', 'bold'],
  techno: ['club', 'dark', 'precise'], house: ['club', 'playful'], edm: ['club', 'intense', 'neon'], trance: ['club', 'space', 'fast'], dnb: ['fast', 'intense'], dubstep: ['intense', 'dark', 'futuristic'],
  club: ['club'], rave: ['club', 'neon', 'intense'], party: ['party', 'playful', 'club'], festival: ['club', 'concert'], concert: ['concert'], stage: ['concert'],
  trap: ['dark', 'intense', 'bold'], hiphop: ['bold', 'graphic', 'dark'], rap: ['bold', 'graphic', 'dark'], drill: ['dark', 'intense', 'mono'],
  rock: ['intense', 'vintage'], metal: ['metal', 'dark', 'intense'], punk: ['graphic', 'bold'], indie: ['organic', 'artful', 'vintage'], pop: ['playful', 'bright', 'modern'],
  lofi: ['vintage', 'calm', 'warm'], jazz: ['warm', 'vintage', 'elegant'], soul: ['warm', 'elegant'], rnb: ['warm', 'elegant', 'dreamy'], classical: ['elegant', 'calm', 'precise'], piano: ['elegant', 'calm', 'mono'],
  acoustic: ['acoustic', 'natural', 'calm'], folk: ['natural', 'warm', 'organic'], cinematic: ['epic', 'space'], epic: ['epic'], film: ['epic', 'vintage'],
  retro: ['vintage'], vintage: ['vintage'], synthwave: ['vintage', 'neon', 'driving', 'night'], '80s': ['vintage', 'neon'], neon: ['neon'], cyberpunk: ['neon', 'futuristic', 'dark'],
  future: ['futuristic'], futuristic: ['futuristic'], space: ['space'], galaxy: ['space'], cosmic: ['space', 'epic'], stars: ['space'], sky: ['natural', 'space'],
  nature: ['natural', 'organic'], forest: ['natural'], ocean: ['cool', 'natural'], water: ['cool', 'liquid'], liquid: ['liquid'], fire: ['warm', 'intense'], ice: ['cool', 'minimal'], gold: ['warm', 'elegant'],
  minimal: ['minimal'], clean: ['clean', 'minimal'], simple: ['minimal'], elegant: ['elegant'], luxury: ['elegant', 'dark', 'minimal'], professional: ['clean', 'minimal', 'modern'], business: ['clean', 'minimal', 'podcast'],
  podcast: ['podcast', 'clean'], interview: ['podcast', 'clean'], voice: ['podcast', 'vocal'], mono: ['mono'], monochrome: ['mono'], psychedelic: ['psychedelic'], trippy: ['psychedelic'], weird: ['psychedelic', 'artful'],
  red: ['warm'], orange: ['warm'], warm: ['warm'], cold: ['cool'], cool: ['cool'], blue: ['cool'], green: ['natural'], pink: ['dreamy', 'warm'], purple: ['dreamy', 'neon'],
  glass: ['modern', 'elegant'], ink: ['artful', 'organic'], particles: ['space', 'futuristic'], graphic: ['graphic'], poster: ['graphic', 'bold'], bold: ['bold'], fast: ['fast'], slow: ['calm'],
};
const COLOR_WORDS = {
  red: ['ember', 'infrared', 'crimson_void'], orange: ['ember', 'copper', 'sunroom'], gold: ['copper', 'solar', 'sunroom'], yellow: ['citrus', 'sunroom'], green: ['moss', 'matcha', 'lagoon'], teal: ['lagoon', 'tide'],
  blue: ['tide', 'deepfield', 'porcelain'], purple: ['orchid', 'dusk', 'volt'], pink: ['peony', 'orchid', 'sakura'], black: ['mono', 'noir'], white: ['paper', 'porcelain'], mono: ['mono', 'noir', 'paper'], monochrome: ['mono', 'paper'],
};
const LAYER_WORDS = {
  vinyl: 'vinyl_disc', record: 'vinyl_disc', cover: 'cover_card', artwork: 'cover_card', album: 'cover_card', lyrics: 'lyrics', karaoke: 'lyrics', bars: 'bars', spectrum: 'bars', equalizer: 'bars',
  waveform: 'track_wave', wave: 'waveform', ring: 'radial_ring', circle: 'radial_ring', particles: 'particles', dust: 'particles', bokeh: 'particles', title: 'title_card', progress: 'progress_bar', prism: 'prism_halo', network: 'neural_mesh',
};

/** Read a written brief. Returns what was understood so the UI can show it. */
export function readBrief(text = '') {
  const quoted = [...text.matchAll(/["“”']([^"“”']{1,60})["“”']/g)].map((m) => m[1].trim()).filter(Boolean);
  const words = text.toLowerCase().replace(/["“”'][^"“”']*["“”']/g, ' ').replace(/lo-fi/g, 'lofi').replace(/hip[- ]hop/g, 'hiphop').replace(/r&b/g, 'rnb').match(/[a-z0-9]+/g) || [];
  const tags = {};
  const used = [];
  const palettes = [];
  const layers = new Set();
  const avoid = new Set();
  const scenes = [];
  words.forEach((w, i) => {
    const neg = ['no', 'without', 'not', 'never'].includes(words[i - 1]);
    const stem = [w, w.replace(/s$/, ''), w.replace(/y$/, ''), w.replace(/(ing|ed)$/, '')];
    const key = stem.find((k) => LEXICON[k]);
    const layer = LAYER_WORDS[w] || LAYER_WORDS[w.replace(/s$/, '')];
    const scene = SCENES.find((s) => s.name.toLowerCase().split(' ').some((n) => n.length > 3 && (n === w || n === `${w}s` || `${n}s` === w)) || s.id === w);
    if (key) for (const t of LEXICON[key]) tags[t] = (tags[t] || 0) + (neg ? -1.5 : 1);
    if (!neg && COLOR_WORDS[w]) palettes.push(...COLOR_WORDS[w]);
    if (layer) (neg ? avoid : layers).add(layer);
    if (scene && !neg) scenes.push(scene.id);
    if (key || layer || scene || COLOR_WORDS[w]) used.push(neg ? `no ${w}` : w);
  });
  return { tags, palettes, layers: [...layers], avoid: [...avoid], scenes, text: quoted[0] || '', understood: [...new Set(used)] };
}

/** Tags implied by the analysed song. */
export function songTags(profile) {
  if (!profile) return {};
  const t = {};
  const add = (k, v) => { t[k] = (t[k] || 0) + v; };
  const a = profile.arousal;
  if (a > 0.62) { add('intense', 1); add('club', 0.8); add('fast', 0.4); }
  if (a < 0.38) { add('calm', 1.1); add('minimal', 0.5); add('dreamy', 0.5); }
  if (profile.mode === 'minor') { add('dark', 0.7); add('cool', 0.2); } else { add('bright', 0.4); add('warm', 0.4); }
  if (profile.brightness > 0.55) { add('futuristic', 0.4); add('neon', 0.3); } else add('warm', 0.4);
  if (profile.bpm > 135) add('fast', 0.7);
  if (profile.bpm < 90) add('vintage', 0.3);
  const s = profile.strengths || {};
  if ((s.mid || 0) > (s.subBass || 0) * 1.2) add('elegant', 0.4);
  return t;
}

const score = (tags, want) => tags.split(' ').reduce((n, t) => n + (want[t] || 0), 0);

const FONT_BY = (want, r) => {
  const v = (k) => Math.max(0, want[k] || 0);
  const list = [
    ['sans', 1 + v('minimal') + v('clean') + v('modern')], ['serif', 0.6 + v('elegant') + v('calm') + v('acoustic')], ['italic', 0.5 + v('dreamy') + v('warm') + v('vintage') * 0.6],
    ['syne', 0.5 + v('playful') + v('artful')], ['anton', 0.4 + v('intense') + v('bold') + v('graphic') * 1.2], ['wide', 0.4 + v('futuristic') + v('space') + v('club') * 0.6], ['mono', 0.25 + v('precise') + v('mono') * 0.4],
  ];
  return r.weighted(list, (x) => x[1] ** 1.5)[0];
};

const b = (source, target, amount, smooth = 0.3) => ({ source, target, amount: Math.round(amount * 100) / 100, smooth, invert: false });

/** Layouts authored for 9:16. `need` limits when they can appear. */
const LAYOUTS = [
  { id: 'hero-cover', w: (c) => (c.art ? 3 : 0.8), make: (c, r) => [
    ['cover_card', 0.5, 0.4, 0.72, 0.405, { style: r.pick(['rounded', 'float', 'square']), bindings: [b('subBass', 'scale', 0.1 + c.energy * 0.2, 0.2)] }],
    ['title_card', 0.5, 0.71, 0.82, 0.1, { font: c.font }],
    r.chance(0.6) ? ['track_wave', 0.5, 0.83, 0.72, 0.045, { accent: 'c1' }] : ['progress_bar', 0.5, 0.83, 0.66, 0.035, { style: 'time' }],
  ] },
  { id: 'vinyl', w: (c) => (c.art ? 1.4 : 0.5) + Math.max(0, c.want.vintage || 0) + (c.want.warm || 0) * 0.4, make: (c, r) => [
    ['vinyl_disc', 0.5, 0.42, 0.84, 0.4, { style: r.pick(['classic', 'color', 'sleeve']), bindings: [b('energy', 'spin', 0.5, 0.7)] }],
    ['title_card', 0.5, 0.74, 0.8, 0.1, { font: c.font }],
    ['progress_bar', 0.5, 0.85, 0.6, 0.02, {}],
  ] },
  { id: 'poster', w: (c) => 1 + (c.want.bold || 0) + (c.want.graphic || 0) + (c.text ? 2 : 0), make: (c, r) => [
    ['kinetic_text', 0.5, r.pick([0.5, 0.84]), 0.9, r.range(0.13, 0.22), { text: c.text, style: r.pick(['pop', 'echo', 'stretch', 'wave']), font: r.pick([c.font, 'anton', 'wide']), bindings: [b('subBass', 'scale', 0.15 + c.energy * 0.4, 0.15)] }],
    ['custom_text', 0.5, 0.075, 0.7, 0.022, { text: r.pick(['Out now', 'New single', 'Now playing', 'Listen now']), style: 'spaced', font: 'sans' }],
  ] },
  { id: 'type-wall', w: (c) => 0.3 + c.energy + (c.text ? 1 : 0), make: (c) => [
    ['kinetic_text', 0.5, 0.5, 0.92, 0.56, { text: c.text, style: 'repeat', font: 'anton', bindings: [] }],
  ] },
  { id: 'quiet', w: (c) => 1.2 + (c.want.minimal || 0) * 1.4 + (c.want.calm || 0) + (1 - c.energy), make: (c, r) => [
    ['title_card', 0.5, r.pick([0.8, 0.86, 0.14]), 0.78, 0.1, { font: c.font }],
  ] },
  { id: 'centre-title', w: (c) => 0.9 + (c.want.dreamy || 0) + (c.want.epic || 0), make: (c) => [
    ['title_card', 0.5, 0.5, 0.84, 0.17, { font: c.font, bindings: [b('energy', 'glow', 0.4, 0.5)] }],
  ] },
  { id: 'ring', w: (c) => 0.8 + c.energy, make: (c, r) => [
    ['radial_ring', 0.5, 0.43, 0.9, 0.506, { style: r.pick(['bars', 'line', 'dots', 'petals']), detail: r.range(0.35, 0.8), bindings: [b('subBass', 'scale', 0.15 + c.energy * 0.3, 0.15)] }],
    ...(c.art ? [['cover_card', 0.5, 0.43, 0.42, 0.236, { style: 'circle', bindings: [b('subBass', 'scale', 0.15)] }]] : []),
    ['title_card', 0.5, 0.82, 0.8, 0.09, { font: c.font }],
  ] },
  { id: 'glass-card', w: (c) => 0.7 + (c.want.modern || 0) + (c.want.clean || 0) * 1.5, make: (c, r) => [
    ['glass', 0.5, 0.78, 0.88, 0.2, {}],
    ['title_card', 0.5, 0.755, 0.76, 0.085, { style: 'left', font: c.font }],
    [r.pick(['progress_bar', 'track_wave']), 0.5, 0.84, 0.76, 0.03, {}],
  ] },
  { id: 'spectrum-floor', w: (c) => 0.7 + c.energy * 0.9, make: (c, r) => [
    ['bars', 0.5, 0.9, 0.96, 0.16, { style: r.pick(['round', 'mirror', 'area', 'blocks']), detail: r.range(0.3, 0.8) }],
    ['title_card', 0.5, r.pick([0.16, 0.5]), 0.84, 0.13, { font: c.font }],
  ] },
];

const EXTRAS = [
  (c, r) => ['particles', 0.5, 0.5, 1, 1, { style: c.energy > 0.6 ? r.pick(['sparks', 'dust']) : r.pick(['dust', 'bokeh', 'snow']), detail: r.range(0.2, 0.45), blend: c.light ? 'source-over' : 'screen', opacity: 0.8 }],
  (c, r) => ['shockwave_ring', 0.5, 0.44, 0.98, 0.55, { style: r.pick(['ring', 'burst', 'square']), opacity: 0.7 }],
  (c, r) => ['chrome_ribbon', 0.5, 0.52, 1, 0.24, { style: r.pick(['silk', 'wire']), detail: r.range(0.3, 0.7), opacity: 0.75 }],
  (c, r) => ['orbital_constellation', 0.5, 0.44, 0.9, 0.5, { style: r.pick(['orbit', 'atom']), detail: r.range(0.3, 0.6), opacity: 0.85 }],
  (c, r) => ['prism_halo', 0.5, 0.44, 0.8, 0.45, { style: r.pick(['prism', 'hex', 'star']), detail: r.range(0.3, 0.7), opacity: 0.8 }],
  (c, r) => ['fluid_aura', 0.5, 0.44, 0.9, 0.5, { style: r.pick(['fill', 'line']), opacity: 0.6 }],
];

/**
 * @param {object} o
 * @param {object} o.base current project (song details, artwork, format and locks come from it)
 * @param {object|null} o.profile analysis profile
 * @param {string} o.brief written direction
 * @param {number|null} o.energy 0..1, or null to follow the song
 * @param {number} o.complexity 0..1
 * @param {{scene?:boolean,palette?:boolean,layers?:boolean}} o.lock parts to keep
 * @param {string[]} o.avoidScenes scenes already shown in this batch
 */
export function generate({ base, profile = null, brief = '', energy = null, complexity = 0.4, seed = 1, lock = {}, avoidScenes = [] }) {
  const r = rng(seed);
  const read = readBrief(brief);
  const want = { ...songTags(profile) };
  for (const [k, v] of Object.entries(read.tags)) want[k] = (want[k] || 0) + v * 2.2;
  let e = energy ?? profile?.arousal ?? 0.5;
  if (energy === null) e += 0.12 * (read.tags.intense || 0) - 0.14 * (read.tags.calm || 0);
  e = Math.max(0.05, Math.min(1, e));

  // Scene
  const named = read.scenes.filter((s) => !avoidScenes.includes(s));
  const sceneDef = named.length ? sceneById(r.pick(named)) : r.weighted(SCENES, (s) => {
    const [lo, hi] = s.energy;
    const miss = e < lo ? lo - e : e > hi ? e - hi : 0;
    const fit = Math.exp(-miss * 7);
    return fit * Math.exp(score(s.tags, want) * 0.55) * (avoidScenes.includes(s.id) ? 0.02 : 1);
  });
  const scene = lock.scene ? clone(base.scene) : sceneRef(sceneDef.id, {
    values: sceneDef.values.map((v) => Math.max(0.03, Math.min(0.97, v + r.range(-0.28, 0.28)))),
    speed: 0.65 + e * 0.7 + r.range(-0.1, 0.15),
    seed: Math.floor(r() * 9999),
    symmetry: sceneDef.group !== 'Spectrum' && sceneDef.group !== 'World' && r.chance(0.1 + 0.25 * Math.max(0, want.psychedelic || 0)) ? r.pick([1, 3, 6, 8]) : 0,
  });

  // Palette
  const entries = Object.entries(PALETTES);
  const artPalette = base.palette.id === 'custom' && base.artwork && r.chance(0.5);
  let palette;
  if (lock.palette || artPalette) palette = clone(base.palette);
  else if (read.palettes.length) palette = { id: r.pick(read.palettes) };
  else palette = { id: r.weighted(entries, ([, p]) => Math.exp(score(p.tags, want) * 0.6) * (isLight(p) && e > 0.75 && !(want.light > 0) ? 0.2 : 1))[0] };
  const light = palette.id === 'custom' ? isLight(palette) : isLight(PALETTES[palette.id]);

  // Finish
  const j = (v, d) => Math.max(0, Math.min(1, v + r.range(-d, d)));
  const pts = sceneDef.post;
  const post = lock.scene ? { ...base.post } : {
    ...DEFAULT_POST,
    bloom: light ? 0.05 : j((pts.bloom ?? 0.35) + e * 0.08, 0.1),
    trail: pts.trail ? j(pts.trail, 0.12) : r.chance(0.25 * e) ? r.range(0.15, 0.5) : 0,
    chroma: e > 0.6 ? r.range(0, 0.3) : r.range(0, 0.08),
    vignette: light ? 0.15 : r.range(0.2, 0.5),
    grain: Math.max(0, r.range(0.05, 0.25) + 0.15 * (want.vintage > 0 ? 1 : 0)),
    contrast: r.range(1, 1.12),
  };

  // Motion follows whichever parts of the song are strongest.
  const str = profile?.strengths || {};
  const ranked = ['subBass', 'bass', 'mid', 'high', 'transient'].sort((x, y) => (str[y] || 0.3) - (str[x] || 0.3));
  const bindings = lock.scene ? clone(base.bindings) : [
    b(ranked[0], 'zoom', 0.12 + e * 0.35, 0.3 - e * 0.15),
    b('energy', 'warp', 0.25 + e * 0.45, 0.6),
    ...(e > 0.55 ? [b('beat', 'flash', 0.08 + (e - 0.5) * 0.4, 0.2)] : [b(ranked[1], 'glow', 0.3, 0.5)]),
    ...(e > 0.7 && r.chance(0.6) ? [b('transient', 'chroma', 0.4, 0.2)] : []),
    ...(r.chance(0.18) ? [b(ranked[2], 'hue', 0.15, 0.7)] : []),
  ];

  // Layers
  let layers;
  if (lock.layers) layers = clone(base.layers);
  else {
    const c = { want, energy: e, art: Boolean(base.artwork), text: read.text, font: FONT_BY(want, r), light };
    const pool = LAYOUTS.filter((l) => !(l.id === 'vinyl' && read.avoid.includes('vinyl_disc')) && !(l.id === 'hero-cover' && read.avoid.includes('cover_card')));
    const forced = read.layers.includes('vinyl_disc') ? 'vinyl' : read.layers.includes('cover_card') ? 'hero-cover' : read.text ? r.pick(['poster', 'poster', 'type-wall']) : null;
    const layout = pool.find((l) => l.id === forced) || r.weighted(pool, (l) => Math.max(0.05, l.w(c)));
    const specs = [];
    let extra = Math.round(complexity * 3 - 0.4 + r.range(-0.3, 0.4));
    const extras = [...EXTRAS];
    while (extra-- > 0 && extras.length) specs.push(extras.splice(Math.floor(r() * extras.length), 1)[0](c, r));
    specs.push(...layout.make(c, r));
    const lyrics = base.layers.find((l) => l.type === 'lyrics');
    if (read.layers.includes('lyrics') || lyrics) {
      specs.splice(0, specs.length, ...specs.filter((s) => !['kinetic_text', 'title_card', 'cover_card', 'vinyl_disc'].includes(s[0])));
      specs.push(['lyrics', 0.5, 0.5, 0.86, 0.42, { style: r.pick(['stack', 'words', 'single']), font: c.font, ...(lyrics ? { text: lyrics.text } : {}) }], ['title_card', 0.5, 0.9, 0.8, 0.05, { style: 'inline' }]);
      scene.dim = Math.max(scene.dim, 0.35);
    }
    for (const type of read.layers) {
      if (!specs.some((s) => s[0] === type)) {
        const l = createLayer(type);
        specs.push([type, l.x, type === 'bars' ? 0.88 : l.y, l.w, l.h, { bindings: l.bindings }]);
      }
    }
    layers = specs.filter((s) => !read.avoid.includes(s[0])).map(([type, x, y, w, h, over]) => createLayer(type, { x, y, w, h, ...over }));
    layers = adaptLayers(layers, 'tiktok', base.format);
    // Keep text readable on bright, busy scenes.
    for (const l of layers) if (l.shade) l.shade = ['iridescent', 'nebula', 'pillars', 'ink', 'terrain', 'tunnel', 'silk'].includes(scene.id) ? 0.55 : 0.35;
    if (['iridescent', 'halftone', 'ink', 'pillars', 'contour'].includes(scene.id)) scene.dim = Math.max(scene.dim, 0.18);
  }

  return { ...base, seed, scene, palette, post, bindings, layers, cues: lock.scene ? clone(base.cues) : [], nodes: lock.layers ? base.nodes : {}, frames: lock.layers ? base.frames : {} };
}

/** Several distinct designs from one brief. */
export function generateBatch(options, count = 6) {
  const used = [];
  return Array.from({ length: count }, (_, i) => {
    const p = generate({ ...options, seed: (options.seed + i * 7919) >>> 0, avoidScenes: used });
    used.push(p.scene.id);
    return p;
  });
}

/** Small variations around one design. */
export function mutate(project, seed, amount = 0.35) {
  const r = rng(seed);
  const p = clone({ ...project, assets: {} });
  p.assets = project.assets;
  p.seed = seed;
  p.scene.values = p.scene.values.map((v) => Math.max(0, Math.min(1, v + r.range(-amount, amount))));
  p.scene.seed = Math.floor(r() * 9999);
  p.scene.speed = Math.max(0.3, Math.min(2, p.scene.speed * r.range(0.8, 1.25)));
  if (r.chance(0.45)) {
    const cur = PALETTES[p.palette.id];
    const near = Object.entries(PALETTES).filter(([id, x]) => id !== p.palette.id && (!cur || isLight(x) === isLight(cur)));
    const want = Object.fromEntries((cur?.tags || '').split(' ').map((t) => [t, 1]));
    p.palette = { id: r.weighted(near, ([, x]) => Math.exp(score(x.tags, want)))[0] };
  }
  p.post.bloom = Math.max(0, Math.min(1, p.post.bloom + r.range(-0.15, 0.15)));
  for (const l of p.layers) if (r.chance(0.35)) l.detail = Math.max(0, Math.min(1, l.detail + r.range(-0.3, 0.3)));
  return p;
}

/**
 * Auto-direct: change the scene where the song changes.
 * Loud sections get energetic relatives, quiet ones calmer relatives; the palette
 * family stays put unless `recolor` is set, so the video still reads as one piece.
 */
export function autoDirect(project, analysis, { seed = 1, recolor = false } = {}) {
  const r = rng(seed);
  const cues = [];
  const base = isClassic(project.scene.id) ? null : sceneById(project.scene.id);
  const byLabel = new Map();
  let prev = project.scene.id;
  analysis.sections.forEach((s, i) => {
    if (i === 0) return;
    let look = byLabel.get(s.label);
    if (!look || look.scene.id === prev) {
      const want = Object.fromEntries((base?.tags || 'dark').split(' ').map((t) => [t, 1]));
      const def = r.weighted(SCENES, (x) => {
        if (x.id === prev) return 0;
        const miss = s.level < x.energy[0] ? x.energy[0] - s.level : s.level > x.energy[1] ? s.level - x.energy[1] : 0;
        return Math.exp(-miss * 8) * Math.exp(score(x.tags, want) * 0.7);
      });
      look = {
        scene: sceneRef(def.id, { speed: 0.6 + s.level * 0.9, seed: Math.floor(r() * 9999), dim: project.scene.dim }),
        palette: recolor ? { id: r.pick(Object.keys(PALETTES).slice(0, 14)) } : clone(project.palette),
      };
      byLabel.set(s.label, look);
    }
    prev = look.scene.id;
    cues.push({ t: s.start, ...clone(look) });
  });
  return cues;
}
