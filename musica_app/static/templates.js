/**
 * MUSICA | Templates
 * Complete, art-directed starting points. Each is authored for 9:16 and adapted
 * to other frames by `adaptLayers`.
 */

import { createLayer } from './layers.js';
import { DEFAULT_POST, adaptLayers, defaultProject, sceneRef } from './project.js';

const b = (source, target, amount = 0.5, smooth = 0.3) => ({ source, target, amount, smooth, invert: false });
const L = (type, x, y, w, h, over = {}) => [type, { x, y, w, h, ...over }];
const T = (id, name, category, tags, scene, values, palette, post, bindings, layers, sceneOver = {}) => ({
  id, name, category, tags, scene, values, palette, post, bindings, layers, sceneOver,
});

const PULSE = [b('subBass', 'zoom', 0.25, 0.25), b('energy', 'warp', 0.4, 0.6)];
const SOFT = [b('energy', 'warp', 0.3, 0.8), b('bass', 'glow', 0.25, 0.6)];
const HARD = [b('subBass', 'zoom', 0.5, 0.15), b('beat', 'flash', 0.25, 0.2), b('energy', 'warp', 0.7, 0.4), b('transient', 'chroma', 0.4, 0.2)];

export const TEMPLATES = [
  T('single-release', 'Single Release', 'Release', 'cover art elegant release minimal', 'silk', [0.35, 0.5, 0.45, 0.45], 'ember', { bloom: 0.25 }, SOFT, [
    L('cover_card', 0.5, 0.4, 0.74, 0.416, { bindings: [b('subBass', 'scale', 0.12)] }),
    L('title_card', 0.5, 0.7, 0.8, 0.1, { style: 'stack', font: 'serif' }),
    L('track_wave', 0.5, 0.82, 0.72, 0.045, { color: 'fg', accent: 'fg' }),
  ]),
  T('record-player', 'Record Player', 'Release', 'vinyl warm vintage lofi jazz soul', 'mesh', [0.55, 0.45, 0.4, 0.45], 'copper', { bloom: 0.1, grain: 0.35 }, SOFT, [
    L('vinyl_disc', 0.5, 0.42, 0.86, 0.36, { style: 'sleeve', bindings: [b('energy', 'spin', 0.55, 0.7)] }),
    L('title_card', 0.5, 0.71, 0.84, 0.1, { style: 'stack', font: 'italic' }),
    L('progress_bar', 0.5, 0.82, 0.62, 0.035, { style: 'time' }),
  ]),
  T('glass-player', 'Glass Player', 'Release', 'modern clean player glass pop', 'fluted', [0.45, 0.6, 0.5, 0], 'dusk', { bloom: 0.2 }, SOFT, [
    L('glass', 0.5, 0.52, 0.86, 0.64),
    L('cover_card', 0.5, 0.42, 0.72, 0.405, { bindings: [b('subBass', 'scale', 0.08)] }),
    L('title_card', 0.5, 0.705, 0.72, 0.08, { style: 'left' }),
    L('progress_bar', 0.5, 0.79, 0.72, 0.03, { style: 'time' }),
  ]),
  T('monolith', 'Monolith', 'Release', 'bold minimal mono dramatic', 'mercury', [0.25, 0.4, 0.5, 0.5], 'mono', { bloom: 0.3, vignette: 0.5 }, PULSE, [
    L('kinetic_text', 0.5, 0.84, 0.9, 0.14, { text: '', style: 'pop', font: 'anton', bindings: [] }),
    L('custom_text', 0.5, 0.075, 0.6, 0.022, { text: 'Out now', style: 'spaced', font: 'sans' }),
  ]),
  T('soft-focus', 'Soft Focus', 'Release', 'dreamy pop light calm pastel', 'mesh', [0.4, 0.5, 0.5, 0.3], 'peony', { bloom: 0.05 }, SOFT, [
    L('cover_card', 0.5, 0.41, 0.6, 0.34, { style: 'circle', bindings: [b('energy', 'spin', 0.12, 0.8)] }),
    L('radial_ring', 0.5, 0.41, 0.98, 0.55, { style: 'line', color: 'c3', accent: 'c1', bindings: [] }),
    L('title_card', 0.5, 0.79, 0.8, 0.11, { font: 'italic' }),
  ]),

  T('karaoke', 'Karaoke', 'Lyrics', 'lyrics karaoke vocal pop', 'aurora', [0.45, 0.5, 0.45, 0.2], 'deepfield', { bloom: 0.45 }, SOFT, [
    L('lyrics', 0.5, 0.52, 0.86, 0.46, { style: 'stack', align: 'left', accent: 'fg' }),
    L('title_card', 0.5, 0.115, 0.86, 0.05, { style: 'inline' }),
    L('progress_bar', 0.5, 0.9, 0.86, 0.02),
  ], { dim: 0.35 }),
  T('big-words', 'Big Words', 'Lyrics', 'lyrics bold kinetic rap loud', 'halftone', [0.4, 0.6, 0.45, 0.5], 'sunroom', { bloom: 0.05 }, HARD, [
    L('lyrics', 0.5, 0.5, 0.9, 0.5, { style: 'words', font: 'anton', accent: 'c1' }),
    L('title_card', 0.5, 0.9, 0.84, 0.045, { style: 'inline' }),
  ], { dim: 0.45 }),
  T('verse', 'Verse', 'Lyrics', 'lyrics minimal light poetic acoustic', 'contour', [0.35, 0.4, 0.5, 0.2], 'paper', { bloom: 0, grain: 0.3 }, SOFT, [
    L('lyrics', 0.5, 0.48, 0.8, 0.34, { style: 'single', font: 'serif' }),
    L('title_card', 0.5, 0.87, 0.8, 0.07, { font: 'italic' }),
  ], { dim: 0.55 }),

  T('main-stage', 'Main Stage', 'Club', 'club festival edm intense beams', 'beams', [0.6, 0.45, 0.6, 0.5], 'infrared', { bloom: 0.6, chroma: 0.15 }, HARD, [
    L('kinetic_text', 0.5, 0.45, 0.92, 0.2, { text: '', style: 'echo', font: 'anton', bindings: [b('subBass', 'scale', 0.45, 0.12)] }),
    L('bars', 0.5, 0.9, 0.92, 0.12, { style: 'mirror', detail: 0.6 }),
  ]),
  T('warp-drive', 'Warp Drive', 'Club', 'fast space techno trance intense', 'hyperspace', [0.6, 0.6, 0.5, 0.5], 'volt', { bloom: 0.6, trail: 0.25, chroma: 0.2 }, HARD, [
    L('radial_ring', 0.5, 0.45, 0.86, 0.484, { style: 'bars', detail: 0.7, bindings: [b('subBass', 'scale', 0.4, 0.12), b('beat', 'glow', 0.8, 0.2)] }),
    L('title_card', 0.5, 0.83, 0.8, 0.09, { font: 'wide' }),
  ]),
  T('warehouse', 'Warehouse', 'Club', 'techno dark mono industrial tunnel', 'tunnel', [0.5, 0.45, 0.3, 0.2], 'mono', { bloom: 0.5, grain: 0.4, contrast: 1.15 }, HARD, [
    L('kinetic_text', 0.5, 0.5, 0.9, 0.5, { text: '', style: 'repeat', font: 'wide', bindings: [] }),
  ], { dim: 0.2 }),
  T('dancefloor', 'Dancefloor', 'Club', 'disco house colourful playful pillars', 'pillars', [0.3, 0.6, 0.55, 0.25], 'citrus', { bloom: 0.25 }, PULSE, [
    L('title_card', 0.5, 0.86, 0.86, 0.12, { style: 'plate', font: 'syne' }),
  ]),
  T('particle-core', 'Particle Core', 'Club', 'futuristic particles dark precise bass', 'swarm', [0.6, 0.65, 0.65, 0], 'lagoon', { bloom: 0.5, trail: 0.35 }, HARD, [
    L('title_card', 0.5, 0.88, 0.8, 0.07, { font: 'mono' }),
  ]),

  T('night-drive', 'Night Drive', 'Mood', 'synthwave retro vintage driving night', 'terrain', [0.35, 0.3, 0.55, 0.9], 'vaporwave', { bloom: 0.45, grain: 0.3, chroma: 0.15 }, PULSE, [
    L('title_card', 0.5, 0.17, 0.86, 0.13, { font: 'italic', bindings: [b('bass', 'glow', 0.5, 0.4)] }),
  ]),
  T('northern', 'Northern', 'Mood', 'ambient calm natural sky dreamy', 'aurora', [0.5, 0.55, 0.5, 0.35], 'moss', { bloom: 0.45 }, SOFT, [
    L('title_card', 0.5, 0.84, 0.76, 0.1, { font: 'serif' }),
    L('particles', 0.5, 0.35, 1, 0.7, { style: 'dust', color: 'fg', accent: 'c2', detail: 0.25, opacity: 0.7 }),
  ]),
  T('deep-space', 'Deep Space', 'Mood', 'ambient cinematic space epic', 'galaxy', [0.7, 0.65, 0.45, 0.2], 'deepfield', { bloom: 0.55, trail: 0.2 }, SOFT, [
    L('title_card', 0.5, 0.86, 0.8, 0.09, { font: 'wide' }),
  ]),
  T('cloudbreak', 'Cloudbreak', 'Mood', 'dreamy epic nebula cinematic', 'nebula', [0.6, 0.45, 0.5, 0.35], 'orchid', { bloom: 0.45 }, SOFT, [
    L('particles', 0.5, 0.5, 1, 1, { style: 'bokeh', color: 'c4', accent: 'c1', detail: 0.35, blend: 'screen' }),
    L('title_card', 0.5, 0.5, 0.82, 0.16, { font: 'italic' }),
  ]),
  T('rainy-window', 'Rainy Window', 'Mood', 'lofi study calm blue chill', 'fluted', [0.6, 0.45, 0.6, 0], 'glacier', { bloom: 0.2, grain: 0.35 }, SOFT, [
    L('waveform', 0.5, 0.5, 0.8, 0.12, { style: 'line', color: 'fg', bindings: [b('mid', 'glow', 0.6, 0.4)] }),
    L('title_card', 0.5, 0.82, 0.76, 0.08, { font: 'sans' }),
  ]),

  T('unknown-signal', 'Unknown Signal', 'Minimal', 'minimal ridgelines vintage mono', 'ridge', [0.5, 0.6, 0.6, 0.45], 'mono', { bloom: 0.1, grain: 0.25 }, [b('energy', 'warp', 0.3, 0.6)], [
    L('title_card', 0.5, 0.92, 0.8, 0.06, { font: 'sans' }),
  ]),
  T('one-line', 'One Line', 'Minimal', 'minimal strings elegant acoustic classical', 'strings', [0.5, 0.3, 0.5, 0.5], 'glacier', { bloom: 0.4 }, SOFT, [
    L('title_card', 0.5, 0.78, 0.7, 0.08, { font: 'serif' }),
  ]),
  T('print', 'Print', 'Minimal', 'graphic light halftone poster', 'halftone', [0.5, 0.6, 0.35, 0.5], 'paper', { bloom: 0, grain: 0.3 }, [b('subBass', 'zoom', 0.3, 0.2)], [
    L('kinetic_text', 0.5, 0.88, 0.88, 0.12, { text: '', style: 'stretch', font: 'anton', bindings: [] }),
    L('custom_text', 0.5, 0.075, 0.7, 0.022, { text: 'New music', style: 'spaced', font: 'sans' }),
  ]),
  T('echo', 'Echo', 'Minimal', 'minimal halo elegant dark', 'halo', [0.6, 0.4, 0.5, 0.3], 'tide', { bloom: 0.45 }, PULSE, [
    L('title_card', 0.5, 0.5, 0.42, 0.09, { font: 'sans' }),
  ]),

  T('podcast', 'Podcast Clip', 'Voice', 'podcast talk interview clean business', 'orb', [0.4, 0.4, 0.45, 0.5], 'porcelain', { bloom: 0.1 }, SOFT, [
    L('custom_text', 0.5, 0.095, 0.5, 0.036, { text: 'Podcast', style: 'pill', font: 'sans', color: 'c1' }),
    L('lyrics', 0.5, 0.74, 0.84, 0.12, { style: 'words', text: 'Drop in your captions here\nand sync them as you listen' }),
    L('title_card', 0.5, 0.9, 0.84, 0.06, {}),
  ]),
  T('audiogram', 'Audiogram', 'Voice', 'podcast quote waveform clean business', 'mesh', [0.25, 0.5, 0.35, 0.6], 'tide', { bloom: 0.05 }, SOFT, [
    L('cover_card', 0.5, 0.3, 0.44, 0.2475, { bindings: [] }),
    L('title_card', 0.5, 0.49, 0.84, 0.1, {}),
    L('bars', 0.5, 0.66, 0.8, 0.12, { style: 'mirror', color: 'fg', accent: 'fg', detail: 0.4 }),
    L('progress_bar', 0.5, 0.82, 0.8, 0.035, { style: 'time' }),
  ]),
  T('oil', 'Oil & Water', 'Mood', 'psychedelic liquid playful indie', 'iridescent', [0.45, 0.45, 0.5, 0.5], 'sunroom', { bloom: 0.2 }, PULSE, [
    L('title_card', 0.5, 0.5, 0.86, 0.2, { font: 'syne' }),
  ]),
  T('ritual', 'Ritual', 'Club', 'psychedelic fractal mystic trance', 'fractal', [0.4, 0.45, 0.45, 0.4], 'orchid', { bloom: 0.45, trail: 0.2 }, PULSE, [
    L('title_card', 0.5, 0.87, 0.8, 0.09, { font: 'wide' }),
  ], { symmetry: 6 }),
];

export const TEMPLATE_CATEGORIES = ['Release', 'Lyrics', 'Club', 'Mood', 'Minimal', 'Voice'];
export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || null;

/** Build a project from a template, keeping the song details and artwork of `base`. */
export function applyTemplate(t, base = defaultProject()) {
  const layers = t.layers.map(([type, over]) => createLayer(type, over));
  const lyrics = base.layers.find((l) => l.type === 'lyrics' && l.text)?.text;
  if (lyrics) for (const l of layers) if (l.type === 'lyrics') l.text = lyrics;
  return {
    ...base,
    name: base.name === 'Untitled' ? t.name : base.name,
    scene: sceneRef(t.scene, { values: [...t.values], ...t.sceneOver }),
    palette: { id: t.palette },
    post: { ...DEFAULT_POST, ...t.post },
    bindings: t.bindings.map((x) => ({ ...x })),
    layers: adaptLayers(layers, 'tiktok', base.format),
    cues: [],
    nodes: {},
    frames: {},
  };
}
