/**
 * MUSICA | Command palette
 * Fuzzy search over every action, plus typed wiring such as "connect kick vinyl spin".
 */

import { h, icon } from './ui.js';
import { SOURCES } from './analysis.js';
import { LAYER_TARGETS, LAYER_TYPES, SCENE_TARGETS } from './layers.js';

const SOURCE_ALIASES = {
  beat: 'beat', tempo: 'beat', bpm: 'beat', pitch: 'pitch', note: 'pitch', mid: 'mid', melody: 'mid', vocal: 'mid', vocals: 'mid', bass: 'bass', groove: 'bass', bassline: 'bass',
  energy: 'energy', dynamics: 'energy', loudness: 'energy', rms: 'energy', sub: 'subBass', subbass: 'subBass', kick: 'subBass', transient: 'transient', transients: 'transient', attack: 'transient', snare: 'transient', drum: 'transient',
  high: 'high', treble: 'high', presence: 'high', air: 'high', hihat: 'high', centroid: 'centroid', brilliance: 'centroid', bright: 'centroid', brightness: 'centroid', spread: 'spread', harmonic: 'spread', harmonics: 'spread', chord: 'spread', density: 'spread',
};
const ELEMENT_ALIASES = {
  radial: 'radial_ring', ring: 'radial_ring', bars: 'bars', spectrum: 'bars', wave: 'waveform', waveform: 'waveform', oscilloscope: 'waveform', orb: 'orb', particles: 'particles', particle: 'particles', dust: 'particles',
  vinyl: 'vinyl_disc', disc: 'vinyl_disc', record: 'vinyl_disc', album: 'cover_card', cover: 'cover_card', artwork: 'cover_card', aura: 'fluid_aura', fluid: 'fluid_aura', neural: 'neural_mesh', mesh: 'neural_mesh', network: 'neural_mesh',
  prism: 'prism_halo', halo: 'prism_halo', shockwave: 'shockwave_ring', pulse: 'shockwave_ring', kinetic: 'kinetic_text', type: 'kinetic_text', chrome: 'chrome_ribbon', liquid: 'chrome_ribbon', ribbon: 'chrome_ribbon',
  orbital: 'orbital_constellation', stars: 'orbital_constellation', constellation: 'orbital_constellation', orbits: 'orbital_constellation', title: 'title_card', progress: 'progress_bar', watermark: 'custom_text', text: 'custom_text', lyrics: 'lyrics', image: 'image', glass: 'glass',
  scene: 'scene', background: 'scene',
};
const TARGET_ALIASES = {
  scale: 'scale', size: 'scale', pulse: 'scale', glow: 'glow', bloom: 'glow', spin: 'spin', rotate: 'spin', rotation: 'spin', flash: 'flash', opacity: 'flash', fade: 'flash', lift: 'lift', float: 'lift', sway: 'sway', shake: 'shake',
  hue: 'hue', color: 'hue', colour: 'hue', chroma: 'chroma', zoom: 'zoom', warp: 'warp', speed: 'warp',
};

/** Parse typed wiring. Returns { verb, source, element, target } or null. */
export function parseCommand(input) {
  const w = String(input).trim().replace(/^\//, '').toLowerCase().split(/\s+/).filter((x) => x && !['to', 'the', 'with', 'and'].includes(x));
  if (['connect', 'wire', 'link', 'map'].includes(w[0])) {
    const source = SOURCE_ALIASES[w[1]];
    const element = ELEMENT_ALIASES[w[2]] || LAYER_TYPES.find((t) => t.type === w[2])?.type;
    if (!source || !element) return null;
    const list = element === 'scene' ? SCENE_TARGETS : LAYER_TARGETS;
    let target = TARGET_ALIASES[w[3]] || (element === 'scene' ? 'zoom' : 'scale');
    if (element === 'scene' && target === 'scale') target = 'zoom';
    if (!list.some((t) => t.id === target)) target = list[0].id;
    return { verb: 'connect', source, element, target };
  }
  if (w[0] === 'add') {
    const element = ELEMENT_ALIASES[w[1]] || LAYER_TYPES.find((t) => t.type === w[1])?.type;
    return element && element !== 'scene' ? { verb: 'add', element } : null;
  }
  if (['disconnect', 'unwire', 'unlink'].includes(w[0])) return { verb: 'disconnect' };
  return null;
}

function rank(q, text) {
  const t = text.toLowerCase();
  if (!q) return 1;
  const i = t.indexOf(q);
  if (i === 0) return 100;
  if (i > 0) return t[i - 1] === ' ' ? 80 : 50;
  const words = q.split(/\s+/);
  if (words.length > 1 && words.every((w) => t.includes(w))) return 60;
  return 0;
}

export function openCommands(app, list) {
  const input = h('input', { type: 'text', placeholder: 'Search actions, scenes, templates, or type “connect kick vinyl spin”', 'aria-label': 'Search commands', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'cmdList' });
  const out = h('div.cmd-list', { id: 'cmdList', role: 'listbox' });
  const el = h('dialog.cmd', { 'aria-label': 'Commands' }, h('label.cmd-input', null, icon('search'), input, h('kbd', null, 'esc')), out);
  let hits = [];
  let at = 0;
  const run = (c) => {
    el.close();
    c.run();
  };
  const draw = () => {
    const q = input.value.trim().toLowerCase().replace(/^\//, '');
    const typed = parseCommand(q);
    hits = list.map((c) => ({ c, r: rank(q, `${c.name} ${c.keys || ''}`) + (c.group === 'Actions' ? 1 : 0) })).filter((x) => x.r > (q ? 2 : 1)).sort((a, b) => b.r - a.r).slice(0, 40).map((x) => x.c);
    if (typed) {
      const el2 = typed.element === 'scene' ? 'Scene' : LAYER_TYPES.find((t) => t.type === typed.element)?.name;
      const name = typed.verb === 'connect' ? `Wire ${SOURCES.find((s) => s.id === typed.source).name} to ${el2}, ${[...LAYER_TARGETS, ...SCENE_TARGETS].find((t) => t.id === typed.target).name.toLowerCase()}` : typed.verb === 'add' ? `Add ${el2}` : 'Remove all wires';
      hits.unshift({ name, icon: 'automap', group: 'Run', run: () => app.actions.runCommand(typed) });
    }
    at = 0;
    let g = '';
    out.replaceChildren(...hits.flatMap((c, i) => {
      const row = h('button', { type: 'button', role: 'option', id: `cmd${i}`, tabIndex: -1, onclick: () => run(c), onpointermove: () => { if (at !== i) { at = i; mark(); } } }, icon(c.icon || 'chevron'), h('span', null, c.name), c.hint && h('kbd', null, c.hint));
      const head = c.group !== g ? [h('h4', null, c.group)] : [];
      g = c.group;
      return [...head, row];
    }));
    if (!hits.length) out.append(h('p.muted', null, 'No match. Try a scene name, “export”, or “add vinyl”.'));
    mark();
  };
  const mark = () => {
    const rows = [...out.querySelectorAll('button')];
    rows.forEach((r, i) => r.setAttribute('aria-selected', String(i === at)));
    rows[at]?.scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', `cmd${at}`);
  };
  input.addEventListener('input', draw);
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      mark();
    } else if (e.key === 'Enter' && hits[at]) {
      e.preventDefault();
      run(hits[at]);
    }
  });
  el.addEventListener('pointerdown', (e) => { if (e.target === el) el.close(); });
  el.addEventListener('close', () => el.remove());
  document.body.append(el);
  el.showModal();
  input.focus();
  draw();
}
