/**
 * MUSICA | App shell
 * Owns the project store, audio engine and renderer, runs the frame loop, and wires
 * the stage, patch view, timeline, panels and inspector to one set of actions.
 */

import { AudioEngine } from './audio.js';
import { SOURCES } from './analysis.js';
import { LAYER_TYPES, createLayer, layerType, loadFonts } from './layers.js';
import {
  FORMATS, Store, clone, decodeLegacyPatch, decodeShare, defaultProject, encodeShare, formatById, imageToDataURL, migrateLegacyDesigns, sanitizeProject, sceneRef, setFormat, storage,
} from './project.js';
import { Renderer, activeCue, sceneName } from './renderer.js';
import { autoDirect, generate } from './generator.js';
import { TEMPLATES, applyTemplate } from './templates.js';
import { LOOKS, lookById, lookParts } from './looks.js';
import { openTool, quickBar, songMenu } from './quick.js';
import { SCENES, sceneById } from './scenes.js';
import { PRESETS } from './presets.js';
import { PALETTES, isLight, luminance, mixHex, paletteFromPixels, resolvePalette } from './palettes.js';
import { Stage, SAFE_ZONES } from './stage.js';
import { Graph } from './graph.js';
import { Timeline } from './timeline.js';
import { PANELS, buildPanel } from './panels.js';
import { Inspector } from './inspector.js';
import { caption, openExport } from './export-dialog.js';
import { openCommands } from './commands.js';
import { downloadBlob, safeName } from './exporter.js';
import { initVisitorCounter } from './visitor-counter.js';
import { button, closePopover, confirmDialog, dialog, h, icon, iconButton, menu, onDrag, popover, segmented, slider, time, toast } from './ui.js';

const $ = (id) => document.getElementById(id);
const VERSION = '5.3.1';
const REPO = 'https://github.com/amilawjsr/musica';
const mobile = matchMedia('(max-width: 899px)');
const cmdKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl ';

const engine = new AudioEngine();
const store = new Store(defaultProject());
const renderer = new Renderer();

const app = {
  engine, store, renderer,
  get project() { return store.project; },
  get time() { return engine.track ? engine.currentTime : 0; },
  get profile() { return engine.track?.analysis?.profile || null; },
  clip: null, server: null, exporting: false, presenting: false, simple: localStorage.getItem('musica_ui') !== 'studio', step: 'song', mode: 'design', panel: null, zoomLabel: null,
  gen: { brief: '', seed: 1, energy: 0.5, auto: true, complexity: 0.4, lock: { scene: false, palette: false, layers: false }, results: [], picked: null },
  meta: () => ({ title: store.project.meta.title || engine.track?.title || '', artist: store.project.meta.artist || engine.track?.artist || '', duration: engine.duration || 0 }),
};

/* ------------------------------------------------------------------ actions */

const act = {
  updateLayer(id, patch, key = null) {
    store.commit((p) => Object.assign(p.layers.find((l) => l.id === id) || {}, patch), key);
  },
  addLayer(type, over = {}) {
    const l = createLayer(type, over);
    const same = app.project.layers.filter((x) => x.type === type).length;
    if (same) l.name = `${l.name} ${same + 1}`;
    store.commit((p) => p.layers.push(l));
    store.select(l.id);
    if (mobile.matches && app.panel === 'elements') openPanel('edit');
    if (type === 'image') act.pickImage(l.id);
    return l.id;
  },
  duplicate({ silent = false } = {}) {
    const l = store.selected;
    if (!l) return null;
    const c = { ...clone(l), id: createLayer(l.type).id, locked: false };
    if (!silent) {
      c.x = Math.min(0.95, l.x + 0.03);
      c.y = Math.min(0.95, l.y + 0.03);
      c.name = `${l.name} copy`.slice(0, 60);
    }
    store.commit((p) => p.layers.splice(p.layers.findIndex((x) => x.id === l.id) + 1, 0, c));
    store.select(c.id);
    return c.id;
  },
  remove() {
    const l = store.selected;
    if (!l) return;
    store.commit((p) => { p.layers = p.layers.filter((x) => x.id !== l.id); });
    store.select(null);
    toast(`Removed ${l.name}`, { action: 'Undo', onAction: () => store.undo() });
  },
  reorder(d) {
    const l = store.selected;
    if (!l) return;
    const i = app.project.layers.indexOf(l);
    const j = Math.max(0, Math.min(app.project.layers.length - 1, i + d));
    if (i !== j) store.commit((p) => p.layers.splice(j, 0, ...p.layers.splice(i, 1)));
  },
  toggleLock() {
    const l = store.selected;
    if (l) act.updateLayer(l.id, { locked: !l.locked });
  },
  layerMenu() {
    const l = store.selected;
    return [
      { icon: 'sliders', label: 'Edit', onclick: () => openInspector() },
      { icon: 'copy', label: 'Duplicate', hint: `${cmdKey}D`, onclick: () => act.duplicate() },
      { icon: 'front', label: 'Bring forward', hint: ']', onclick: () => act.reorder(1) },
      { icon: 'back', label: 'Send backward', hint: '[', onclick: () => act.reorder(-1) },
      { icon: l?.locked ? 'unlock' : 'lock', label: l?.locked ? 'Unlock' : 'Lock', onclick: () => act.toggleLock() },
      { icon: 'eyeOff', label: 'Hide', onclick: () => { act.updateLayer(l.id, { hidden: true }); store.select(null); } },
      null,
      { icon: 'trash', label: 'Delete', danger: true, onclick: () => act.remove() },
    ];
  },
  addBinding(id, b) {
    store.commit((p) => (id ? p.layers.find((l) => l.id === id).bindings : p.bindings).push(b));
  },
  updateBinding(id, i, patch, key = null) {
    store.commit((p) => Object.assign((id ? p.layers.find((l) => l.id === id)?.bindings : p.bindings)?.[i] || {}, patch), key);
  },
  removeBinding(id, i) {
    store.commit((p) => (id ? p.layers.find((l) => l.id === id).bindings : p.bindings).splice(i, 1));
  },
  clearWires() {
    store.commit((p) => {
      p.bindings = [];
      p.layers.forEach((l) => { l.bindings = []; });
    });
    toast('All wires removed', { action: 'Undo', onAction: () => store.undo() });
  },
  /** Route the song's strongest signals to where each element shows them best. */
  autoWire() {
    const s = app.profile?.strengths || {};
    const low = (s.subBass || 0.5) >= (s.bass || 0.4) ? 'subBass' : 'bass';
    const top = (s.mid || 0.5) >= (s.high || 0.4) ? 'mid' : 'high';
    const pulse = (s.beat ?? 0.6) > 0.35 ? 'beat' : 'energy';
    const b = (source, target, amount, smooth = 0.3) => ({ source, target, amount, invert: false, smooth });
    store.commit((p) => {
      p.bindings = [b(low, 'zoom', 0.5), b('energy', 'warp', 0.5, 0.6), b('transient', 'glow', 0.4, 0.2)];
      p.layers.forEach((l) => {
        const g = layerType(l.type).group;
        if (l.type === 'lyrics' || l.type === 'progress_bar') l.bindings = [];
        else if (g === 'Text') l.bindings = [b(pulse, 'scale', 0.2)];
        else if (l.type === 'vinyl_disc') l.bindings = [b('energy', 'spin', 0.6, 0.5), b(low, 'scale', 0.25)];
        else l.bindings = [b(low, 'scale', 0.35), b(top, 'glow', 0.5)];
      });
    });
    toast(app.profile ? 'Wired to this song’s strongest signals' : 'Wired. Add a song to tune it further.', { action: 'Undo', onAction: () => store.undo() });
  },
  applyLook(look, { undo = false } = {}) {
    const parts = lookParts(look);
    ghost();
    app.picked = true;
    welcome(false);
    store.commit((p) => {
      const c = activeCue(p, app.time).to;
      parts.scene.dim = c.scene.dim;
      c.scene = parts.scene;
      c.palette = parts.palette;
      if (!p.cues.length) Object.assign(p, { post: parts.post, bindings: parts.bindings });
    });
    store.select(null);
    if (undo) toast(look.name, { action: 'Undo', onAction: () => store.undo(), ms: 2200 });
  },
  stepLook(d) {
    if (app.step !== 'look') return;
    act.applyLook(panels.looks.step(d));
    app.warm(panels.looks.step(d).scene);
  },
  surprise() {
    if (app.simple) act.applyLook(panels.looks.random(), { undo: true });
    else act.quickGenerate();
  },
  setScene(id, palette = null) {
    ghost();
    store.commit((p) => {
      const c = activeCue(p, app.time).to;
      const seed = c.scene.seed;
      c.scene = sceneRef(id, { dim: c.scene.dim, seed });
      if (palette) c.palette = palette;
      const def = sceneById(id);
      if (def?.post && !p.cues.length) p.post = { ...defaultProject().post, ...def.post };
    });
    store.select(null);
  },
  setPalette(palette) {
    store.commit((p) => { activeCue(p, app.time).to.palette = palette; });
  },
  applyDesign(design) {
    const cur = app.project;
    const next = clone({ ...design, assets: {} });
    Object.assign(next, { assets: cur.assets, artwork: cur.artwork, meta: { ...cur.meta }, name: cur.name, gain: cur.gain, nodes: {}, frames: {} });
    if (next.format !== cur.format) setFormat(next, cur.format);
    store.replace(next);
  },
  useTemplate(t) {
    store.replace(applyTemplate(t, app.project));
    toast(`${t.name} applied`, { action: 'Undo', onAction: () => store.undo() });
  },
  quickGenerate() {
    const g = app.gen;
    act.applyDesign(generate({
      base: app.project, profile: app.profile, brief: g.brief, energy: g.auto ? null : g.energy, complexity: g.complexity, seed: Math.floor(Math.random() * 1e9), lock: g.lock, avoidScenes: [app.project.scene.id],
    }));
    toast(sceneName(app.project.scene.id), { action: 'Undo', onAction: () => store.undo(), ms: 1800 });
  },
  autoDirect() {
    const a = engine.track?.analysis;
    if (!a) return;
    const cues = autoDirect(app.project, a, { seed: Math.floor(Math.random() * 1e9), recolor: false });
    store.commit((p) => { p.cues = cues; });
    toast(cues.length ? `${cues.length} scene changes placed on the timeline` : 'This song has no clear section changes', cues.length ? { action: 'Undo', onAction: () => store.undo() } : {});
  },
  addCue() {
    if (!engine.track) {
      toast('Add a song first, then place scene changes along it');
      return;
    }
    const t = timeline.snap(app.time);
    if (t < 0.5) {
      toast('Move the playhead to where the scene should change');
      return;
    }
    const at = activeCue(app.project, t).to;
    if (app.project.cues.some((c) => Math.abs(c.t - t) < 0.4)) {
      toast('There is already a scene change here');
      return;
    }
    const others = SCENES.filter((s) => s.id !== at.scene.id);
    store.commit((p) => {
      p.cues.push({ t, scene: sceneRef(others[Math.floor(Math.random() * others.length)].id), palette: clone(at.palette) });
      p.cues.sort((a, b) => a.t - b.t);
    });
    engine.seek(t + 0.02);
    store.select(null);
    openPanel('scenes');
    toast(`Scene change at ${time(t)}. Pick a scene for it.`);
  },
  pickSong: () => $('fileSong').click(),
  async loadSong(file) {
    try {
      await engine.load(file);
      welcome(false);
      storage.set('audio', file.size < 6e7 ? { file, name: file.name } : null).catch(() => {});
      engine.play().catch(() => {});
    } catch (e) {
      toast(e.message, { ms: 5000 });
    }
  },
  async loadDemo() {
    toast('Composing the demo track');
    await new Promise((r) => { setTimeout(r, 40); });
    try {
      await engine.loadDemo();
      welcome(false);
      storage.set('audio', { demo: true }).catch(() => {});
      await engine.play();
    } catch (e) {
      if (e.name !== 'NotAllowedError') toast(e.message);
    }
  },
  async toggleMic() {
    if (engine.isLive) {
      engine.stopMic();
      return;
    }
    try {
      await engine.startMic();
      welcome(false);
      toast('Listening. Your visuals now follow the room.');
      panels[app.panel]?.sync?.();
    } catch (e) {
      toast(e.name === 'NotAllowedError' ? 'Microphone access was blocked. Allow it in the browser’s site settings.' : e.message, { ms: 5000 });
    }
  },
  pickArtwork: () => pickImage((url) => {
    const id = `a${Date.now().toString(36)}`;
    store.commit((p) => {
      p.assets = { ...p.assets, [id]: url };
      p.artwork = id;
    });
    toast('Artwork added', { action: 'Use its colours', onAction: () => act.paletteFromArtwork(), ms: 6000 });
  }),
  pickImage: (layerId) => pickImage((url) => {
    const id = `a${Date.now().toString(36)}`;
    store.commit((p) => {
      p.assets = { ...p.assets, [id]: url };
      const l = p.layers.find((x) => x.id === layerId);
      if (l) l.image = id;
    });
  }),
  async paletteFromArtwork() {
    const url = app.project.assets[app.project.artwork];
    if (!url) return;
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = h('canvas', { width: 64, height: 64 });
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, 64, 64);
    act.setPalette(paletteFromPixels(x.getImageData(0, 0, 64, 64).data));
  },
  pickLyrics(id) {
    $('fileLyrics').onchange = async (e) => {
      const f = e.target.files[0];
      e.target.value = '';
      if (f) act.updateLayer(id, { text: (await f.text()).slice(0, 12000) });
      panels.song?.sync(true);
    };
    $('fileLyrics').click();
  },
  async saveDesign() {
    const p = clone(app.project);
    await storage.saveDesign({ id: `d${Date.now().toString(36)}`, name: p.name, updated: Date.now(), project: p });
    panels.templates?.reload();
    toast(`Saved “${p.name}”`, { action: 'View', onAction: () => { openPanel('templates'); panels.templates.showSaved(); } });
  },
  exportFile() {
    downloadBlob(new Blob([JSON.stringify({ app: 'musica', ...app.project })], { type: 'application/json' }), `${safeName(app.project.name)}.musica.json`);
  },
  async openFile(file) {
    try {
      if (file.size > 8e7) throw new Error('too large');
      const raw = JSON.parse(await file.text());
      store.replace(sanitizeProject(raw));
      welcome(false);
      toast(`Opened ${app.project.name}`);
    } catch (_) {
      toast('That file isn’t a MUSICA project');
    }
  },
  async newProject() {
    if (store.canUndo && !(await confirmDialog('Start a new project?', 'Your current design is replaced. You can undo, or save it first.', 'Start new'))) return;
    const p = starter();
    p.format = app.project.format;
    store.replace(p);
    if (app.simple) goStep('song');
    else act.quickGenerate();
  },
  async share() {
    const url = `${location.origin}${location.pathname}#p=${encodeShare(app.project)}`;
    const images = Object.keys(app.project.assets).length;
    if (mobile.matches && navigator.share) {
      navigator.share({ title: app.project.name, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast(images ? 'Link copied. Images and audio aren’t included.' : 'Link copied. It holds the design, not the song.', { ms: 4500 });
    } catch (_) {
      dialog('Share link', h('textarea.input', { rows: 5, readOnly: true, onfocus: (e) => e.target.select() }, url), { className: 'small' });
    }
  },
  runCommand(c) {
    if (c.verb === 'disconnect') act.clearWires();
    else if (c.verb === 'add') act.addLayer(c.element);
    else {
      let id = null;
      if (c.element !== 'scene') id = app.project.layers.find((l) => l.type === c.element)?.id || act.addLayer(c.element);
      act.addBinding(id, { source: c.source, target: c.target, amount: 0.7, invert: false, smooth: 0.3 });
      toast(`${SOURCES.find((s) => s.id === c.source).name} now drives ${c.element === 'scene' ? 'the scene' : LAYER_TYPES.find((t) => t.type === c.element).name.toLowerCase()}`);
    }
  },
};
app.actions = act;

/** What a new project opens with. */
function starter() {
  const { scene, palette, post, bindings } = lookParts(lookById('arches-0-dusk'));
  return Object.assign(defaultProject(), { scene, palette, post, bindings });
}

let imageCallback = null;
function pickImage(cb) {
  imageCallback = cb;
  $('fileImage').click();
}

async function takeImage(file, cb) {
  try {
    cb((await imageToDataURL(file)).url);
  } catch (_) {
    toast('That image can’t be read. Try a JPG, PNG or WebP.');
  }
}

/* -------------------------------------------------------------------- shell */

let dirty = true;
app.invalidate = () => { dirty = true; };

const panels = {};
const panelEl = $('panel');
const inspectorEl = $('inspector');

function openPanel(id) {
  if (app.simple && id !== 'looks') setView('studio');
  if (mobile.matches && id === app.panel && !document.body.classList.contains('sheet-closed') && id !== 'edit') {
    document.body.classList.add('sheet-closed');
    markPanel();
    return;
  }
  document.body.classList.remove('sheet-closed');
  app.panel = id;
  document.body.dataset.panel = id;
  if (id !== 'edit') {
    panels[id] ||= buildPanel(app, id);
    const name = app.simple ? 'Pick a visual' : PANELS.find((p) => p.id === id).name;
    panelEl.replaceChildren(h('h2', null, name), panels[id]);
    panels[id].sync?.();
    panelEl.scrollTop = 0;
  }
  markPanel();
}
app.openPanel = openPanel;

function markPanel() {
  const shut = mobile.matches && document.body.classList.contains('sheet-closed');
  for (const b of $('rail').children) b.setAttribute('aria-current', String(b.dataset.id === app.panel && !shut));
}

function openInspector(focus = null) {
  if (app.simple) {
    goStep('edit', 'text');
    return;
  }
  if (mobile.matches) openPanel('edit');
  if (focus === 'text') requestAnimationFrame(() => inspector.focusText());
}
app.openInspector = openInspector;

$('rail').append(...[...PANELS, { id: 'edit', name: 'Edit', icon: 'sliders' }].map((p) => h('button', { type: 'button', dataset: { id: p.id }, onclick: () => openPanel(p.id) }, icon(p.icon), h('span', null, p.name))));

const stage = new Stage(app, $('stage'));
const graph = new Graph(app, $('graph'));
const timeline = new Timeline(app, $('lanes'));
const inspector = new Inspector(app, inspectorEl);

app.setMode = (mode) => {
  if (mode === app.mode) return;
  app.mode = mode;
  document.body.dataset.mode = mode;
  $('graph').hidden = mode !== 'patch';
  $('stage').classList.toggle('pip', mode === 'patch');
  modeSwitch.sync();
  patchBtn.setAttribute('aria-pressed', String(mode === 'patch'));
  stage.fit();
  if (mode === 'patch') {
    if (mobile.matches) document.body.classList.add('sheet-closed');
    markPanel();
    graph.show();
  }
};

const patchBtn = iconButton('patch', 'Patch view (P)', () => app.setMode(app.mode === 'patch' ? 'design' : 'patch'), { class: 'phone-only' });

/** Simple shows a gallery and four controls; Studio opens every tool on the same project. */
function setView(view) {
  const simple = view === 'simple';
  if (simple !== app.simple || !document.body.dataset.ui) {
    app.simple = simple;
    document.body.dataset.ui = simple ? 'simple' : 'studio';
    localStorage.setItem('musica_ui', document.body.dataset.ui);
    if (simple) app.setMode('design');
    app.panel = null;
    document.body.classList.remove('browse', 'sheet-tall');
    openPanel('looks');
    if (simple) goStep(app.step === 'song' && engine.track ? 'look' : app.step);
    else welcome(false);
  }
  if (!simple) app.setMode(view === 'patch' ? 'patch' : 'design');
  modeSwitch.sync();
  requestAnimationFrame(() => stage.fit());
}
app.setView = setView;

/** Simple is three steps: add a song, pick a visual, edit it. Each shows only its own controls. */
function goStep(step, tool) {
  app.step = step;
  document.body.dataset.step = step;
  localStorage.setItem('musica_step', step);
  store.select(null);
  panels.looks?.browse(false);
  if (step === 'edit') openTool(tool);
  welcome(step === 'song');
  steps.sync();
  requestAnimationFrame(() => {
    stage.fit();
    if (step === 'look') panels.looks?.reveal();
  });
  if (step === 'look' && restored && mobile.matches && !localStorage.getItem('musica_swipe')) {
    localStorage.setItem('musica_swipe', '1');
    setTimeout(() => toast('Swipe the picture to change the visual', { ms: 3500 }), 900);
  }
}
const steps = segmented([['song', 'Song'], ['look', 'Visual'], ['edit', 'Edit']], () => app.step, goStep, { label: 'Steps' });
steps.classList.add('steps');

const modeSwitch = segmented([['simple', 'Simple'], ['studio', 'Studio'], ['patch', 'Patch']], () => (app.simple ? 'simple' : app.mode === 'patch' ? 'patch' : 'studio'), setView, { label: 'View' });
$('modeSwitch').append(modeSwitch);
$('modeSwitch').after(steps);

const undoBtn = iconButton('undo', 'Undo', () => store.undo());
const redoBtn = iconButton('redo', 'Redo', () => store.redo());
const formatBtn = h('button.btn.btn-ghost.format-btn', { type: 'button', 'aria-label': 'Frame shape', onclick: (e) => formatMenu(e.currentTarget) });
$('topActions').append(undoBtn, redoBtn, formatBtn,
  iconButton('search', `Commands (${cmdKey}K)`, () => commands(), { class: 'wide-only' }),
  button('Share', { kind: 'ghost', class: 'wide-only', onclick: () => act.share() }, 'share'),
  button('Next', { kind: 'primary', class: 'next-btn', onclick: () => goStep('edit') }),
  button('Export', { kind: 'primary', class: 'export-btn', onclick: () => openExport(app) }, 'export'));

function formatMenu(anchor) {
  const p = popover(anchor, h('div.formats', null, FORMATS.map((f) => h('button', {
    type: 'button', 'aria-pressed': String(f.id === app.project.format), onclick: () => {
      p.close();
      store.commit((pr) => setFormat(pr, f.id));
    },
  }, h('i', { style: { aspectRatio: `${f.w} / ${f.h}` } }), h('span', null, h('b', null, f.name), h('small', null, f.ratio))))), { align: 'end' });
}

$('brandBtn').addEventListener('click', (e) => menu(e.currentTarget, [
  ...((mobile.matches || app.simple) && store.canRedo ? [{ icon: 'redo', label: 'Redo', onclick: () => store.redo() }] : []),
  { icon: 'plus', label: 'New project', onclick: () => act.newProject() },
  { icon: 'folder', label: 'Open project file', onclick: () => $('fileProject').click() },
  { icon: 'save', label: 'Save design', hint: `${cmdKey}S`, onclick: () => act.saveDesign() },
  { icon: 'export', label: 'Download project file', onclick: () => act.exportFile() },
  { icon: 'share', label: 'Share link', onclick: () => act.share() },
  null,
  { icon: 'fullscreen', label: 'Full screen', hint: 'F', onclick: () => present() },
  { icon: 'command', label: 'Commands', hint: `${cmdKey}K`, onclick: () => commands() },
  { icon: 'keyboard', label: 'Keyboard shortcuts', hint: '?', onclick: () => shortcuts() },
  { icon: 'layout', label: app.simple ? 'Open Studio' : 'Back to Simple', onclick: () => setView(app.simple ? 'studio' : 'simple') },
  { icon: 'moon', label: document.documentElement.dataset.theme === 'dark' ? 'Light appearance' : 'Dark appearance', onclick: () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true) },
  null,
  { icon: 'coffee', label: 'Support MUSICA', onclick: () => support() },
  { icon: 'info', label: 'About', onclick: () => about() },
]));

const nameEl = $('projectName');
nameEl.addEventListener('input', () => store.commit((p) => { p.name = nameEl.value || 'Untitled'; }, 'name'));
nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') nameEl.blur(); });

app.zoomLabel = h('button.zoom', { type: 'button', 'aria-label': 'Zoom level, click to fit', onclick: () => stage.fit() }, '100%');
$('stageTools').append(
  button('Surprise me', { kind: 'ghost', class: 'surprise', 'data-tip': 'New design (G)', onclick: () => act.surprise() }, 'create'),
  iconButton('minus', 'Zoom out', () => stage.zoomTo(stage.view.z / 1.25), { class: 'wide-only' }), app.zoomLabel, iconButton('plus', 'Zoom in', () => stage.zoomTo(stage.view.z * 1.25), { class: 'wide-only' }),
  patchBtn,
  iconButton('safe', 'Safe zones', (e) => menu(e.currentTarget, [
    ...Object.entries(SAFE_ZONES).map(([id, z]) => ({ icon: stage.safe === id ? 'check' : 'safe', label: z.name, onclick: () => stage.setSafe(stage.safe === id ? null : id) })),
    { icon: 'eyeOff', label: 'Hide', onclick: () => stage.setSafe(null) },
  ])),
  iconButton('fullscreen', 'Full screen (F)', () => present()));

$('work').append(iconButton('chevron', 'Previous visual', () => act.stepLook(-1), { class: 'step prev' }), iconButton('chevron', 'Next visual', () => act.stepLook(1), { class: 'step next' }));

/* Phone Studio: the tools can be pulled up to give long lists room. */
const grip = h('button.grip', { type: 'button', 'aria-label': 'Resize tools', 'aria-expanded': 'false', onclick: () => tall(!document.body.classList.contains('sheet-tall')) }, h('i.grip-line'));
function tall(on) {
  document.body.classList.toggle('sheet-tall', on);
  grip.setAttribute('aria-expanded', String(on));
}
onDrag(grip, tall);
panelEl.before(grip);

$('quick').append(...quickBar(app));
/** Start compiling a scene before it is needed. */
app.warm = (scene) => { try { renderer.engine?.prepare(scene); } catch (_) { /* reported when it is drawn */ } };

/* The last picture stays on top and melts away once the next scene is ready. */
let ghostEl = null;
function ghost() {
  if (!renderer.canvas.width || !stage.board) return;
  ghostEl?.remove();
  ghostEl = h('canvas.ghost', { width: renderer.canvas.width, height: renderer.canvas.height });
  ghostEl.getContext('2d').drawImage(renderer.canvas, 0, 0);
  stage.board.append(ghostEl);
}
function settleGhost() {
  if (!ghostEl || renderer.pending) return;
  const g = ghostEl;
  ghostEl = null;
  g.classList.add('out');
  setTimeout(() => g.remove(), 420);
}

/* ---------------------------------------------------------------- transport */

const playBtn = h('button.play', { type: 'button', 'aria-label': 'Play', onclick: () => playToggle() }, icon('play'));
const clock = h('output.clock', null, '0:00');
const loopBtn = iconButton('loop', 'Loop a clip', () => {
  if (!engine.track) toast('Add a song first');
  else if (app.clip) app.setClip(null);
  else {
    const d = app.profile?.drops?.[30];
    const s = d === undefined ? app.time : d.start ?? d;
    app.setClip(s, Math.min(engine.duration, s + 30));
    engine.seek(s);
  }
});
const vol = iconButton('volume', 'Volume', (e) => popover(e.currentTarget, h('div.vol-pop', null, slider({ label: 'Volume', get: () => engine.volume, set: (v) => { engine.setVolume(v); localStorage.setItem('musica_volume', String(v)); } })), { align: 'end' }), { class: 'wide-only' });
$('transport').append(playBtn, clock, h('span.spacer'), iconButton('cue', 'Add scene change here', () => act.addCue()), loopBtn, vol);
const v0 = Number(localStorage.getItem('musica_volume') ?? 0.9);
engine.setVolume(Number.isFinite(v0) ? v0 : 0.9);

function playToggle() {
  if (engine.isLive) engine.stopMic();
  else if (!engine.track) act.loadDemo();
  else Promise.resolve(engine.toggle()).catch(() => toast('The browser blocked playback. Press play again.'));
}

app.setClip = (start, end) => {
  app.clip = start === null || start === undefined ? null : { start: Math.max(0, start), end: Math.min(engine.duration, end) };
  engine.loop = app.clip;
  loopBtn.setAttribute('aria-pressed', String(Boolean(app.clip)));
  timeline.syncClip();
};

app.setExporting = (v) => {
  app.exporting = v;
  document.body.classList.toggle('exporting', v);
  if (!v) stage.layout();
};

/* -------------------------------------------------------------------- theme */

function setTheme(t, save = false) {
  document.documentElement.dataset.theme = t;
  if (save) localStorage.setItem('musica_theme', t);
  accentKey = '';
  accent();
  timeline.draw();
  if (graph.visible) graph.sync();
}

let accentKey = '';
/** The interface borrows one readable colour from the current palette. */
function accent() {
  const pal = resolvePalette(activeCue(app.project, app.time).to.palette);
  const dark = document.documentElement.dataset.theme === 'dark';
  const key = `${dark}${pal.colors.join()}`;
  if (key === accentKey) return;
  accentKey = key;
  const sat = (c) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    return Math.max(r, g, b) - Math.min(r, g, b);
  };
  let c = [...pal.colors].sort((a, b) => sat(b) - sat(a))[0];
  for (let i = 0; i < 12 && (dark ? luminance(c) < 0.3 : luminance(c) > 0.2); i++) c = mixHex(c, dark ? '#ffffff' : '#000000', 0.14);
  const s = document.documentElement.style;
  s.setProperty('--glow', [...pal.colors].sort((a, b) => sat(b) - sat(a))[0]);
  s.setProperty('--glow2', pal.colors[2]);
  s.setProperty('--accent', c);
  s.setProperty('--on-accent', isLight(c) ? '#0c0c0d' : '#ffffff');
  timeline.draw();
}

/* ------------------------------------------------------------------ dialogs */

/** The first step: one clear question over the moving picture. */
function welcome(show) {
  const el = $('welcome');
  if (!show && app.simple && app.step === 'song') {
    goStep('look');
    return;
  }
  el.hidden = !show;
  if (show) drawWelcome();
}
function drawWelcome() {
  const t = engine.track;
  const on = t || engine.isLive;
  $('welcome').replaceChildren(h('div', null,
    h('h1', null, on ? (engine.isLive ? 'Live input' : t.title) : 'Add your song'),
    h('p', null, on ? 'This is the song in your video.' : 'Pick a visual, make it yours, get a video.'),
    h('div.row-btns', null,
      on ? button('Pick a visual', { kind: 'primary', class: 'big', onclick: () => welcome(false) }, 'looks') : button('Choose a song', { kind: 'primary', class: 'big', onclick: () => act.pickSong() }, 'upload'),
      on ? button('Change song', { class: 'big', onclick: () => act.pickSong() }, 'upload') : button('Try the demo', { class: 'big', onclick: () => act.loadDemo() }, 'play')),
    h('div.row-btns.quiet', null,
      !on && h('button.link', { type: 'button', onclick: () => welcome(false) }, 'Skip for now'),
      h('button.link', { type: 'button', onclick: (e) => songMenu(app, e.currentTarget) }, 'More options'))));
}

function shortcuts() {
  const rows = [['Space', 'Play or pause'], ['G', 'New design'], [`${cmdKey}K`, 'Commands'], [`${cmdKey}Z`, 'Undo'], [`${cmdKey}⇧Z`, 'Redo'], [`${cmdKey}D`, 'Duplicate'], [`${cmdKey}S`, 'Save design'], [`${cmdKey}E`, 'Export'], ['P', 'Design or patch view'], ['C', 'Add scene change'], ['F', 'Full screen'], ['0', 'Fit to screen'], ['← →', 'Previous or next visual (Simple)'], ['Arrows', 'Nudge layer, with Shift ×10'], ['[  ]', 'Send back or forward'], ['Del', 'Delete layer'], ['Space + drag', 'Pan the canvas'], ['Alt + drag', 'Duplicate while moving']];
  dialog('Keyboard shortcuts', h('dl.keys', null, rows.map(([k, v]) => h('div', null, h('dt', null, h('kbd', null, k)), h('dd', null, v)))), { className: 'small' });
}

function link(label, href, kind = 'soft', ic = null) {
  return h(`a.btn.btn-${kind}`, { href, target: '_blank', rel: 'noopener' }, ic && icon(ic), h('span', null, label));
}

function about() {
  const count = h('b', null, '–');
  dialog('About MUSICA', h('div.about', null,
    h('img.about-logo', { src: './logo.svg', alt: '' }),
    h('p.lead', null, 'A music visual studio that runs on your own device. Songs, images and designs never leave it.'),
    h('p.muted', null, `Version ${VERSION}. Free and open source, by Amila Wijesooriya. `, count, ' visits so far.'),
    h('div.row-btns', null, link('Star on GitHub', REPO, 'soft', 'star'), link('Fork', `${REPO}/fork`), link('Releases', `${REPO}/releases`), link('Guide', `${REPO}/blob/main/docs/USER_GUIDE.md`)),
    h('div.row-btns', null, link('Portfolio', 'https://amilawjsr.github.io/'), link('LinkedIn', 'https://www.linkedin.com/in/amilawijesooriya/'), button('Support', { onclick: () => support() }, 'coffee'))), { className: 'small' });
  initVisitorCounter(count, null).catch(() => {});
}

function support() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  let amount = 10;
  const url = () => `https://www.paypal.com/donate/?business=amilawjsrxeon%40gmail.com&no_recurring=0&item_name=Support+MUSICA+Studio+by+Amila+Wijesooriya&currency_code=USD&amount=${amount}`;
  const go = link('', url(), 'primary', 'coffee');
  const custom = h('input.input', { type: 'number', min: '1', step: '1', 'aria-label': 'Amount in US dollars', oninput: () => { amount = Math.max(1, Math.round(custom.valueAsNumber || 1)); draw(); } });
  const pick = segmented([[5, '$5'], [10, '$10'], [25, '$25']], () => amount, (v) => { amount = Number(v); custom.value = v; draw(); }, { label: 'Amount' });
  const draw = () => {
    go.href = url();
    go.querySelector('span').textContent = `Give $${amount} with PayPal`;
    pick.sync();
  };
  custom.value = '10';
  draw();
  dialog('Support MUSICA', h('div.about', null, h('p', null, 'MUSICA is free. If it helped your release, a coffee keeps it moving.'), pick, h('label.field', null, h('span.field-label', null, 'Another amount, USD'), custom), go, h('p.muted.fine', null, 'Checkout happens on PayPal.')), { className: 'small' });
}

function commands() {
  const a = (name, ic, run, hint = '', keys = '') => ({ name, icon: ic, run, hint, keys, group: 'Actions' });
  openCommands(app, [
    a(app.simple ? 'Surprise me' : 'New design', 'create', () => act.surprise(), 'G', 'generate surprise random'),
    a('Export video', 'export', () => openExport(app), `${cmdKey}E`, 'render mp4 download'),
    a(engine.isPlaying ? 'Pause' : 'Play', 'play', playToggle, 'Space'),
    a('Choose a song', 'upload', () => act.pickSong(), '', 'load audio mp3'),
    a('Load the demo song', 'demo', () => act.loadDemo()),
    a(engine.isLive ? 'Stop live input' : 'Go live with the microphone', 'mic', () => act.toggleMic(), '', 'mic vj'),
    a('Direct my song', 'direct', () => (app.profile ? act.autoDirect() : toast('Add a song first')), '', 'auto cues scenes'),
    a('Auto-wire to this song', 'automap', () => act.autoWire(), '', 'connect reactions'),
    a('Add scene change here', 'cue', () => act.addCue(), 'C'),
    a(app.simple ? 'Open Studio, with every tool' : 'Back to Simple', 'layout', () => setView(app.simple ? 'studio' : 'simple'), '', 'mode advanced easy view'),
    a('Switch design and patch view', 'patch', () => setView(app.mode === 'patch' ? 'studio' : 'patch'), 'P', 'nodes canvas'),
    a('Add artwork', 'image', () => act.pickArtwork(), '', 'cover'),
    a('Save design', 'save', () => act.saveDesign(), `${cmdKey}S`),
    a('Share link', 'share', () => act.share()),
    a('Copy social caption', 'copy', () => navigator.clipboard.writeText(caption(app)).then(() => toast('Caption copied'), () => toast('Copying is blocked in this browser')), '', 'hashtags'),
    a('Full screen', 'fullscreen', () => present(), 'F', 'present'),
    a('Remove all wires', 'clear', () => act.clearWires(), '', 'disconnect'),
    a('Switch light and dark', 'moon', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true), '', 'theme'),
    a('Keyboard shortcuts', 'keyboard', () => shortcuts(), '?'),
    a('About MUSICA', 'info', () => about()),
    ...FORMATS.map((f) => ({ name: `${f.name} ${f.ratio}`, icon: 'ratio', group: 'Frame', keys: 'format size', run: () => store.commit((p) => setFormat(p, f.id)) })),
    ...LAYER_TYPES.map((t) => ({ name: `Add ${t.name}`, icon: t.type, group: 'Elements', run: () => act.addLayer(t.type) })),
    ...LOOKS.map((l) => ({ name: l.name, icon: 'looks', group: 'Visuals', keys: `look ${l.tags}`, run: () => act.applyLook(l) })),
    ...TEMPLATES.map((t) => ({ name: t.name, icon: 'templates', group: 'Templates', keys: `template ${t.tags}`, run: () => act.useTemplate(t) })),
    ...SCENES.map((s) => ({ name: s.name, icon: 'scenes', group: 'Scenes', keys: `scene ${s.tags}`, run: () => act.setScene(s.id) })),
    ...Object.entries(PALETTES).map(([id, p]) => ({ name: p.name, icon: 'palette', group: 'Colours', keys: 'palette colour', run: () => act.setPalette({ id }) })),
    ...PRESETS.map((p) => ({ name: p.name, icon: 'scenes', group: 'Classic scenes', keys: 'classic', run: () => act.setScene(`classic:${p.id}`, { id: p.palette }) })),
  ]);
}

/* --------------------------------------------------------------- fullscreen */

async function present(on = !app.presenting) {
  if (on === app.presenting) return;
  app.presenting = on;
  document.body.classList.toggle('presenting', on);
  if (on) {
    app.setMode('design');
    store.select(null);
    try { await document.documentElement.requestFullscreen?.(); } catch (_) { /* iPhone: the layout alone fills the screen */ }
  } else if (document.fullscreenElement) document.exitFullscreen();
  requestAnimationFrame(() => stage.fit());
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && app.presenting) present(false); });
$('stage').addEventListener('click', () => { if (app.presenting && !document.fullscreenElement) present(false); });

/* --------------------------------------------------------------------- sync */

let saveT = 0;
let restored = false;
function changed() {
  dirty = true;
  const p = app.project;
  if (document.activeElement !== nameEl) nameEl.value = p.name;
  undoBtn.disabled = !store.canUndo;
  redoBtn.disabled = !store.canRedo;
  const f = formatById(p.format);
  if (formatBtn.dataset.f !== f.id) {
    formatBtn.dataset.f = f.id;
    formatBtn.replaceChildren(h('i', { style: { aspectRatio: `${f.w} / ${f.h}` } }), h('span', null, f.ratio));
  }
  accent();
  panels[app.panel]?.sync?.();
  if (!restored) return;
  clearTimeout(saveT);
  saveT = setTimeout(() => storage.set('project', p).catch(() => {}), 500);
}
store.addEventListener('change', changed);
store.addEventListener('select', () => {
  dirty = true;
  panels.layers?.sync();
});
for (const t of ['track', 'analysis', 'state', 'seek']) {
  engine.addEventListener(t, () => {
    dirty = true;
    playBtn.replaceChildren(icon(engine.isPlaying || engine.isLive ? 'pause' : 'play'));
    playBtn.setAttribute('aria-label', engine.isPlaying || engine.isLive ? 'Pause' : 'Play');
    if (t !== 'seek') {
      panels[app.panel]?.sync?.();
      if (!$('welcome').hidden) drawWelcome();
    }
    if (t === 'seek') renderer.reset();
    if (t === 'track' || t === 'state') graph.nodes.delete('song') && (graph.world.querySelector('.node-song')?.remove(), graph.sync());
  });
}
engine.addEventListener('track', () => {
  app.picked = false;
  app.setClip(null);
  document.body.classList.add('analysing');
});
engine.addEventListener('progress', (e) => document.documentElement.style.setProperty('--analysis', String(e.detail)));
engine.addEventListener('analysis', () => {
  document.body.classList.remove('analysing');
  if (app.simple) {
    // Best matches come first, unless the person is already choosing.
    if (!app.picked && !app.quiet) panels.looks.show('song');
  } else if (!app.quiet) {
    toast(`${app.profile.character}, about ${app.profile.bpm} BPM`, { action: 'Generate to match', onAction: () => {
      openPanel('create');
      app.generate?.();
    }, ms: 6000 });
  }
  app.quiet = false;
});
engine.addEventListener('analysiserror', () => {
  document.body.classList.remove('analysing');
  toast('This song plays, but it couldn’t be analysed. Visuals follow playback live; export needs another file format.', { ms: 7000 });
});

/* --------------------------------------------------------------------- loop */

/* The logo's three legs are sound levels: kick, voice and treble. At rest they form the still logo. */
const REST = [330, 386, 300];
const legs = [...REST];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const markF = $('markF');
const markB = $('markB');
function logoTick(s) {
  const to = s && !calm.matches ? [270 + s.subBass * 130, 290 + s.mid * 120, 260 + s.high * 140] : REST;
  let moved = false;
  to.forEach((v, i) => {
    const d = Math.min(400, v) - legs[i];
    if (Math.abs(d) < 0.5) return;
    legs[i] += d * 0.3;
    moved = true;
  });
  if (!moved) return;
  markF.setAttribute('d', `M104 ${legs[0].toFixed(1)}V202a76 76 0 0 1 152 0V${legs[1].toFixed(1)}`);
  markB.setAttribute('d', `M256 232V202a76 76 0 0 1 152 0V${legs[2].toFixed(1)}`);
}

let last = performance.now();
let cost = 8;
let idleSkip = false;
let cueIndex = -2;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  const moving = engine.isPlaying || engine.isLive;
  if (app.exporting || document.hidden) {
    last = now;
    return;
  }
  // With no song the scene idles at half rate; a paused song only redraws on change.
  if (!moving && engine.track && !dirty && !renderer.pending) {
    logoTick(null);
    last = now;
    return;
  }
  if (!moving && !engine.track && !dirty) {
    idleSkip = !idleSkip;
    if (idleSkip) return;
  }
  last = now;
  dirty = false;
  const sample = engine.sample(app.project.gain, now / 1000, dt);
  const t0 = performance.now();
  renderer.render(app.project, sample, moving || !engine.track ? dt : 0, { meta: app.meta(), layers: !(app.simple && app.step === 'song') });
  settleGhost();
  if (moving || !engine.track) {
    cost += (Math.max(performance.now() - t0, dt * 1000 > 30 ? dt * 1000 - 8 : 0) - cost) * 0.06;
    if (cost > 24 && renderer.renderScale > 0.4) {
      renderer.renderScale = Math.max(0.4, renderer.renderScale - 0.125);
      cost = 14;
    } else if (cost < 7 && renderer.renderScale < 1) {
      renderer.renderScale = Math.min(1, renderer.renderScale + 0.125);
      cost = 12;
    }
  }
  logoTick(moving ? sample : null);
  timeline.tick();
  graph.tick(sample);
  const c = engine.track ? `${time(app.time)} / ${time(engine.duration)}` : engine.isLive ? 'Live' : '0:00';
  if (clock.textContent !== c) clock.textContent = c;
  const i = activeCue(app.project, app.time).index;
  if (i !== cueIndex) {
    cueIndex = i;
    accent();
    if (!store.selected) inspector.sync();
    if (['scenes', 'looks'].includes(app.panel)) panels[app.panel]?.sync();
    if (graph.visible) graph.sync();
  }
}

/* -------------------------------------------------------------------- input */

$('fileSong').addEventListener('change', (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) act.loadSong(f);
});
$('fileImage').addEventListener('change', (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f && imageCallback) takeImage(f, imageCallback);
});
$('fileProject').addEventListener('change', (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) act.openFile(f);
});

let dragDepth = 0;
addEventListener('dragenter', (e) => {
  if (![...(e.dataTransfer?.types || [])].includes('Files')) return;
  dragDepth++;
  document.body.classList.add('dropping');
});
addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) document.body.classList.remove('dropping');
});
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  document.body.classList.remove('dropping');
  takeFile(e.dataTransfer?.files?.[0]);
});
addEventListener('paste', (e) => {
  if (e.target.matches?.('input, textarea')) return;
  takeFile(e.clipboardData?.files?.[0]);
});

function takeFile(f) {
  if (!f) return;
  if (f.type.startsWith('image/')) {
    takeImage(f, (url) => {
      const id = `a${Date.now().toString(36)}`;
      const asLayer = Boolean(app.project.artwork);
      store.commit((p) => {
        p.assets = { ...p.assets, [id]: url };
        if (!asLayer) p.artwork = id;
        else p.layers.push(createLayer('image', { image: id }));
      });
      toast(asLayer ? 'Image added as a layer' : 'Artwork added', asLayer ? {} : { action: 'Use its colours', onAction: () => act.paletteFromArtwork(), ms: 6000 });
    });
  } else if (/\.(json)$/i.test(f.name)) act.openFile(f);
  else if (/\.(lrc)$/i.test(f.name)) {
    f.text().then((text) => {
      const l = app.project.layers.find((x) => x.type === 'lyrics');
      const id = l ? l.id : act.addLayer('lyrics');
      act.updateLayer(id, { text: text.slice(0, 12000) });
    });
  } else act.loadSong(f);
}

addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  const typing = e.target.matches?.('input:not([type=range]):not([type=checkbox]):not([type=color]), textarea, select, [contenteditable]');
  const mod = e.metaKey || e.ctrlKey;
  const k = e.key.toLowerCase();
  const go = (fn) => {
    e.preventDefault();
    fn();
  };
  if (mod && k === 'k') return go(commands);
  if (mod && k === 's') return go(() => act.saveDesign());
  if (mod && k === 'e') return go(() => openExport(app));
  if (typing) {
    if (e.key === 'Escape') e.target.blur();
    return undefined;
  }
  if (mod && k === 'z') return go(() => (e.shiftKey ? store.redo() : store.undo()));
  if (mod && k === 'y') return go(() => store.redo());
  if (mod && k === 'd') return go(() => act.duplicate());
  if (mod || e.altKey) return undefined;
  const sel = store.selected;
  if (e.key === ' ') {
    if (e.target.matches?.('button, a, summary, [role=switch]') && e.target.matches(':focus-visible')) return undefined;
    e.preventDefault();
    if (!e.repeat) {
      stage.space = true;
      spaceAt = performance.now();
      $('stage').classList.add('space');
    }
    return undefined;
  }
  if (e.key === 'Escape') {
    if (app.presenting) return present(false);
    closePopover();
    graph._disarm();
    store.select(null);
    return undefined;
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) return go(() => act.remove());
  if (e.key.startsWith('Arrow') && sel && !sel.locked && !e.target.matches?.('input, [role=radio], [role=slider]')) {
    const d = (e.shiftKey ? 0.02 : 0.002);
    const [dx, dy] = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
    return go(() => act.updateLayer(sel.id, { x: sel.x + dx, y: sel.y + dy }, 'nudge'));
  }
  if (app.simple && app.step === 'look' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.matches?.('input, [role=radio], [role=slider], [role=tab]')) return go(() => act.stepLook(e.key === 'ArrowRight' ? 1 : -1));
  const map = { g: () => act.surprise(), 0: () => (app.mode === 'patch' ? graph.fit() : stage.fit()), f: () => present(), p: () => setView(app.mode === 'patch' ? 'studio' : 'patch'), c: () => act.addCue(), '?': shortcuts, ']': () => act.reorder(1), '[': () => act.reorder(-1) };
  if (map[k]) return go(map[k]);
  return undefined;
});
let spaceAt = 0;
addEventListener('keyup', (e) => {
  if (e.key !== ' ' || !stage.space) return;
  stage.space = false;
  $('stage').classList.remove('space');
  if (performance.now() - spaceAt < 260 && !stage.gesture) playToggle();
});
addEventListener('pointerdown', (e) => {
  // Leave a text field when the canvas is pressed, so shortcuts work again.
  if (e.target.closest('.work') && document.activeElement?.matches?.('input, textarea')) document.activeElement.blur();
});
mobile.addEventListener('change', () => {
  if (!mobile.matches && app.panel === 'edit') openPanel('looks');
  document.body.classList.remove('sheet-closed');
  markPanel();
});

/* --------------------------------------------------------------------- boot */

async function boot() {
  document.body.dataset.mode = 'design';
  let intro = null;
  let first = false;
  const url = new URL(location.href);
  try {
    if (location.hash.startsWith('#p=')) {
      store.project = decodeShare(location.hash.slice(3));
      intro = `Opened ${store.project.name}`;
    } else if (url.searchParams.has('patch')) {
      store.project = decodeLegacyPatch(url.searchParams.get('patch'));
      intro = 'Opened a design from an earlier version';
    } else {
      const saved = await storage.get('project').catch(() => null);
      if (saved) store.project = sanitizeProject(saved);
      else {
        first = true;
        store.project = starter();
      }
    }
  } catch (_) {
    intro = 'That link couldn’t be read, so here is a fresh project';
    store.project = applyTemplate(TEMPLATES[0], defaultProject());
  }
  if (intro) history.replaceState(null, '', url.pathname);
  store.dispatchEvent(new CustomEvent('change', { detail: { reason: 'load' } }));
  restored = true;
  inspector.sync(true);
  if (!first) app.step = ['look', 'edit'].find((x) => x === localStorage.getItem('musica_step')) || 'look';
  setView(app.simple ? 'simple' : 'studio');
  if (mobile.matches && first && !app.simple) document.body.classList.add('sheet-closed');
  markPanel();
  stage.fit();
  requestAnimationFrame(frame);
  if (intro) toast(intro);
  if (first && !app.simple) welcome(true);
  loadFonts().then(() => { dirty = true; });

  // Songs come back too, paused, so work can continue where it stopped.
  if (!first) {
    const audio = await storage.get('audio').catch(() => null);
    if (audio && !engine.track) {
      app.quiet = true;
      if (audio.demo) engine.loadDemo().catch(() => {});
      else engine.load(audio.file).catch(() => {});
    }
  }
  migrateLegacyDesigns().catch(() => {});
  // Only the desktop app answers this; on the web it is a harmless 404.
  if (['127.0.0.1', 'localhost'].includes(location.hostname)) app.server = await fetch('/api/status').then((r) => (r.ok ? r.json() : null)).catch(() => null);
}

window.musica = app;
boot();

