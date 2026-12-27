/**
 * MUSICA | Simple view controls
 * Colours, motion and text: the three things most people change after picking a look.
 */

import { h, icon, menu, slider, toast } from './ui.js';
import { PALETTES, resolvePalette } from './palettes.js';
import { TEMPLATES, applyTemplate, templateById } from './templates.js';
import { thumb } from './thumbs.js';
import { createLayer } from './layers.js';
import { formatById } from './project.js';
import { activeCue } from './renderer.js';

const TEXTS = [['none', 'No text'], ['title', 'Title'], ['single-release', 'Cover'], ['record-player', 'Vinyl'], ['glass-player', 'Player'], ['monolith', 'Poster'], ['karaoke', 'Lyrics'], ['big-words', 'Big words'], ['print', 'Print']]
  .filter(([id]) => id === 'none' || id === 'title' || TEMPLATES.some((t) => t.id === id));

const look = (app) => activeCue(app.project, app.time).to;

/* One tray at a time, beside the picture rather than over it. */
const tray = h('div.tray', { hidden: true });
let openId = null;
let bar = [];
function openTray(id, content) {
  openId = id;
  tray.hidden = !id;
  document.body.classList.toggle('tray-open', Boolean(id));
  tray.replaceChildren(...(content ? [content] : []));
  for (const x of bar) {
    if (x.dataset.tray) x.setAttribute('aria-expanded', String(x.dataset.id === id));
    if (x.dataset.id === 'looks') x.setAttribute('aria-expanded', String(!id));
  }
  tray.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
export const closeTray = () => openTray(null);

function colours(app) {
  const grid = h('div.color-grid', { role: 'group', 'aria-label': 'Colours' });
  const draw = () => grid.replaceChildren(...Object.entries(PALETTES).slice(0, 30).map(([id, p]) => h('button.color-card', {
    type: 'button', 'aria-pressed': String(look(app).palette.id === id), onclick: (e) => {
      app.actions.setPalette({ id });
      for (const c of grid.children) c.setAttribute('aria-pressed', String(c === e.currentTarget));
    },
  }, h('span', { style: { background: p.bg } }, p.colors.map((c) => h('i', { style: { background: c } }))), h('small', null, p.name))));
  draw();
  return grid;
}

/** One dial over scene speed and how strongly the background reacts. */
const level = (app) => Math.max(0, Math.min(1, (look(app).scene.speed - 0.3) / 1.5));
function setLevel(app, v) {
  const ratio = (0.15 + v) / (0.15 + level(app));
  app.store.commit((p) => {
    activeCue(p, app.time).to.scene.speed = 0.3 + v * 1.5;
    for (const b of p.bindings) b.amount = Math.max(0.02, Math.min(1, b.amount * ratio));
  }, 'motion');
}
function motion(app) {
  const s = slider({ label: 'Motion', get: () => level(app), set: (v) => setLevel(app, v), format: (v) => (v < 0.2 ? 'Still' : v < 0.45 ? 'Calm' : v < 0.7 ? 'Lively' : 'Wild') });
  return h('div.motion-tray', null, s, h('p.muted.fine', null, 'How fast it moves, and how hard it hits with the beat.'));
}

function textDesign(project, id) {
  if (id === 'none') return { layers: [], dim: 0 };
  if (id === 'title') return { layers: [createLayer('title_card', { id: 'title' })], dim: 0 };
  const t = templateById(id);
  return { layers: applyTemplate(t, project).layers, dim: t.sceneOver.dim || 0 };
}
export const openText = (app) => openTray('text', text(app));
function text(app) {
  const { store } = app;
  const f = formatById(app.project.format);
  const field = (key, label) => {
    const input = h('input.input', { type: 'text', maxLength: 160, placeholder: app.engine.track?.[key] || label, 'aria-label': label, oninput: () => store.commit((p) => { p.meta[key] = input.value; }, `meta${key}`) });
    input.value = store.project.meta[key];
    return input;
  };
  const cards = TEXTS.map(([id, name]) => {
    const base = { ...app.project, assets: app.project.assets };
    const d = textDesign(base, id);
    const at = look(app);
    const p = { ...base, scene: { ...at.scene, dim: d.dim }, palette: at.palette, cues: [], layers: d.layers };
    return h('button.card', {
      type: 'button', onclick: () => {
        const next = textDesign(app.project, id);
        store.commit((q) => {
          // Words already typed into lyrics are kept when the style changes.
          const old = q.layers.find((l) => l.type === 'lyrics');
          const now = next.layers.find((l) => l.type === 'lyrics');
          if (old && now) now.text = old.text;
          q.layers = next.layers;
          for (const s of [q, ...q.cues]) s.scene.dim = next.dim;
        });
        store.select(null);
      },
    }, h('span.card-media', { style: { aspectRatio: `${f.w} / ${f.h}` } }, thumb(() => p, app.meta)), h('span.card-name', null, name));
  });
  return h('div.text-tray', null, h('div.text-fields', null, field('title', 'Song title'), field('artist', 'Artist'), h('p.muted.fine', null, 'Drag text on the picture to move it.')), h('div.text-grid', null, cards));
}

export function quickBar(app, present) {
  const b = (id, ic, label, run) => h('button', { type: 'button', dataset: { id }, 'aria-label': label, onclick: run }, ic, h('span', null, label));
  const t = (id, ic, label, make) => {
    const x = b(id, ic, label, () => openTray(openId === id ? null : id, openId === id ? null : make(app)));
    x.dataset.tray = '1';
    x.setAttribute('aria-expanded', 'false');
    return x;
  };
  const dots = h('span.dots', { 'aria-hidden': 'true' });
  const sync = () => dots.replaceChildren(...resolvePalette(look(app).palette).colors.slice(0, 3).map((c) => h('i', { style: { background: c } })));
  app.store.addEventListener('change', sync);
  sync();
  bar = [
    b('looks', icon('looks'), 'Looks', closeTray),
    t('colours', dots, 'Colours', colours),
    t('motion', icon('energy'), 'Motion', motion),
    t('text', icon('kinetic_text'), 'Text', text),
    b('surprise', icon('create'), 'Surprise', () => app.actions.surprise()),
    b('full', icon('fullscreen'), 'Full screen', () => present()),
  ];
  bar[0].setAttribute('aria-expanded', 'true');
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && openId && !document.querySelector('dialog[open], .popover')) closeTray(); });
  return [tray, h('div.quick-btns', null, bar)];
}

export function songMenu(app, anchor) {
  const { actions: act, engine } = app;
  const a = engine.track?.analysis;
  const best = a?.profile.drops?.[30];
  menu(anchor, [
    { icon: 'upload', label: engine.track ? 'Choose another song' : 'Choose a song', onclick: () => act.pickSong() },
    { icon: 'demo', label: 'Play the demo', onclick: () => act.loadDemo() },
    { icon: 'mic', label: engine.isLive ? 'Stop live input' : 'Use the microphone', onclick: () => act.toggleMic() },
    ...(a ? [null,
      ...(best !== undefined && a.profile.duration > 30 ? [{ icon: 'drop', label: 'Use the best 30 seconds', onclick: () => {
        const s = best.start ?? best;
        app.setClip(s, s + 30);
        engine.seek(s);
        engine.play();
        toast('Looping the best 30 seconds. Export uses this part.');
      } }] : []),
      ...(a.sections.length > 1 ? [{ icon: 'direct', label: 'Change scenes with the song', onclick: () => act.autoDirect() }] : []),
      ...(app.project.cues.length ? [{ icon: 'clear', label: 'Keep one scene', onclick: () => app.store.commit((p) => { p.cues = []; }) }] : [])] : []),
    null,
    { icon: 'image', label: app.project.artwork ? 'Replace cover art' : 'Add cover art', onclick: () => act.pickArtwork() },
  ]);
}
