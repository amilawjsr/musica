/**
 * MUSICA | Library panels
 * Create, Templates, Scenes, Elements, Layers and Song.
 */

import { button, confirmDialog, h, icon, iconButton, section, segmented, slider, time, toast, toggle } from './ui.js';
import { liveOn, thumb } from './thumbs.js';
import { TEMPLATES, TEMPLATE_CATEGORIES, applyTemplate } from './templates.js';
import { SCENES, SCENE_GROUPS } from './scenes.js';
import { CATEGORIES, PRESETS } from './presets.js';
import { LAYER_GROUPS, LAYER_TYPES, layerType, parseLyrics } from './layers.js';
import { DEFAULT_POST, defaultProject, formatById, sanitizeProject, sceneRef, storage } from './project.js';
import { generateBatch, mutate, readBrief } from './generator.js';
import { activeCue } from './renderer.js';
import { looksPanel } from './gallery.js';

export const PANELS = [
  { id: 'looks', name: 'Visuals', icon: 'looks' },
  { id: 'create', name: 'Create', icon: 'create' },
  { id: 'templates', name: 'Templates', icon: 'templates' },
  { id: 'scenes', name: 'Scenes', icon: 'scenes' },
  { id: 'elements', name: 'Elements', icon: 'elements' },
  { id: 'layers', name: 'Layers', icon: 'layers' },
  { id: 'song', name: 'Song', icon: 'song' },
];

function card(label, get, onclick, meta, { sub = '', ratio = null } = {}) {
  const canvas = thumb(get, meta);
  const el = h('button.card', { type: 'button', onclick, 'aria-label': label || 'Design' }, h('span.card-media', { style: ratio ? { aspectRatio: ratio } : null }, canvas), label && h('span.card-name', null, label, sub && h('small', null, sub)));
  liveOn(el, canvas);
  return el;
}

function chips(options, get, set) {
  const el = segmented(options, get, set, { wrap: true });
  el.className = 'chips';
  return el;
}

const ratioOf = (app) => {
  const f = formatById(app.project.format);
  return `${f.w} / ${f.h}`;
};

/* ------------------------------------------------------------------- create */

const IDEAS = ['Dark techno, fast and intense', 'Warm vinyl for a jazz trio', 'Minimal light poster, "OUT NOW"', 'Dreamy purple space', 'Retro synthwave night drive', 'Clean podcast clip in blue', 'Psychedelic liquid colours'];

function createPanel(app) {
  const s = app.gen;
  const results = h('div.grid.results', { 'aria-live': 'polite' });
  const readout = h('p.brief-read');
  const brief = h('textarea.input', {
    rows: 3, placeholder: 'Describe the look, or leave empty to follow the song', 'aria-label': 'Describe the look', maxLength: 300,
    oninput: () => { s.brief = brief.value; read(); },
    onkeydown: (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) run(); },
  });
  brief.value = s.brief;
  const read = () => {
    const r = readBrief(s.brief);
    const bits = [...r.understood, ...(r.text ? [`“${r.text}”`] : [])];
    readout.replaceChildren(...(bits.length ? ['Using ', ...bits.slice(0, 8).map((b) => h('b', null, b))] : s.brief.trim().length > 3 ? ['No style words recognised yet. Try a mood, genre, colour or element.'] : []));
  };
  const fill = (list, title) => {
    s.results = list;
    s.title = title;
    draw();
  };
  const draw = () => {
    results.replaceChildren(...s.results.map((p, i) => {
      const c = card('', () => p, () => {
        s.picked = i;
        app.actions.applyDesign(p);
        results.querySelectorAll('.card').forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
        more.disabled = false;
      }, app.meta, { ratio: ratioOf(app) });
      c.setAttribute('aria-label', `Design ${i + 1}`);
      c.setAttribute('aria-pressed', String(i === s.picked));
      return c;
    }));
    more.disabled = s.picked === null;
    after.hidden = !s.results.length;
  };
  const run = () => {
    s.seed = Math.floor(Math.random() * 1e9);
    s.picked = 0;
    const list = generateBatch({ base: app.project, profile: app.profile, brief: s.brief, energy: s.auto ? null : s.energy, complexity: s.complexity, seed: s.seed, lock: s.lock });
    fill(list, 'New designs');
    app.actions.applyDesign(list[0]);
  };
  const more = button('More like this', {
    onclick: () => {
      const base = s.results[s.picked] || app.project;
      const list = [base, ...Array.from({ length: 5 }, (_, i) => mutate(base, Math.floor(Math.random() * 1e9) + i))];
      s.picked = 0;
      fill(list, 'Variations');
    },
  }, 'shuffle');
  app.generate = run;
  const energy = slider({ label: 'Energy', get: () => s.energy, set: (v) => { s.energy = v; s.auto = false; auto.sync(); } });
  const auto = toggle('Match the song’s energy', () => s.auto, (v) => { s.auto = v; energy.classList.toggle('dim', v); });
  energy.classList.toggle('dim', s.auto);
  const lockBtn = (id, name) => {
    const b = h('button.chip', { type: 'button', 'aria-pressed': String(Boolean(s.lock[id])), onclick: () => { s.lock[id] = !s.lock[id]; b.setAttribute('aria-pressed', String(s.lock[id])); b.replaceChildren(icon(s.lock[id] ? 'lock' : 'unlock'), name); } }, icon(s.lock[id] ? 'lock' : 'unlock'), name);
    return b;
  };
  const direct = h('div.direct', null);
  const drawDirect = () => {
    const a = app.engine.track?.analysis;
    direct.replaceChildren(
      h('p.muted', null, a ? `Changes scene at each of the ${a.sections.length} sections in this song.` : 'Add a song and MUSICA will change scenes where the music does.'),
      h('div.row-btns', null,
        button('Direct my song', { disabled: !a || a.sections.length < 2, onclick: () => app.actions.autoDirect() }, 'direct'),
        app.project.cues.length ? button('Clear', { onclick: () => app.store.commit((p) => { p.cues = []; }) }) : null));
  };
  const after = h('div', { hidden: true }, results, h('div.row-btns', null, more, button('Shuffle again', { onclick: run }, 'create')));
  const el = h('div.panel-body', null,
    h('div.create-box', null, brief, readout,
      h('div.ideas', null, IDEAS.map((t) => h('button.chip', { type: 'button', onclick: () => { brief.value = s.brief = t; read(); run(); } }, t))),
      button('Generate', { kind: 'primary', class: 'wide', onclick: run }, 'create')),
    after,
    section('Direction', null, auto, energy,
      slider({ label: 'Detail', get: () => s.complexity, set: (v) => { s.complexity = v; }, reset: 0.4 }),
      h('div.field', null, h('span.field-label', null, 'Keep'), h('div.row-btns', null, lockBtn('scene', 'Scene'), lockBtn('palette', 'Colours'), lockBtn('layers', 'Layers')))),
    section('Auto-director', null, direct));
  read();
  draw();
  drawDirect();
  el.sync = drawDirect;
  return el;
}

/* ---------------------------------------------------------------- templates */

function templatesPanel(app) {
  let cat = 'all';
  const grid = h('div.grid');
  const search = h('input.input', { type: 'search', placeholder: 'Search templates', 'aria-label': 'Search templates', oninput: () => draw() });
  let mine = [];
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    if (cat === 'mine') {
      grid.replaceChildren(...mine.filter((d) => d.name.toLowerCase().includes(q)).map((d) => h('div.card-wrap', null,
        card(d.name, () => d.project, async () => {
          app.store.replace(sanitizeProject(d.project));
          toast(`Opened ${d.name}`, { action: 'Undo', onAction: () => app.store.undo() });
        }, null, { ratio: ratioOf(app) }),
        iconButton('trash', `Delete ${d.name}`, async () => {
          if (!(await confirmDialog('Delete design?', `“${d.name}” will be removed from this device.`, 'Delete'))) return;
          await storage.deleteDesign(d.id);
          load();
        }))));
      if (!mine.length) grid.replaceChildren(h('div.empty-note', null, icon('save'), h('p', null, 'Designs you save appear here.'), button('Save current design', { onclick: () => app.actions.saveDesign() })));
      return;
    }
    const hits = TEMPLATES.filter((t) => (cat === 'all' || t.category === cat) && `${t.name} ${t.tags} ${t.category}`.toLowerCase().includes(q));
    grid.replaceChildren(...hits.map((t) => card(t.name, () => applyTemplate(t, { ...app.project, assets: app.project.assets }), () => app.actions.useTemplate(t), app.meta, { ratio: ratioOf(app) })));
    if (!hits.length) grid.append(h('p.muted.span', null, 'Nothing matches. Try “dark”, “lyrics” or “vinyl”.'));
  };
  const load = async () => {
    mine = (await storage.designs().catch(() => [])).sort((a, b) => b.updated - a.updated);
    if (cat === 'mine') draw();
  };
  const el = h('div.panel-body', null, search, chips([['all', 'All'], ...TEMPLATE_CATEGORIES.map((c) => [c, c]), ['mine', 'Saved']], () => cat, (v) => { cat = v; draw(); }), grid);
  draw();
  load();
  el.format = app.project.format;
  el.reload = load;
  el.showSaved = () => { cat = 'mine'; el.querySelector('.chips').sync(); load(); };
  el.sync = () => {
    if (el.format !== app.project.format) {
      el.format = app.project.format;
      draw();
    }
  };
  return el;
}

/* ------------------------------------------------------------------- scenes */

function scenesPanel(app) {
  let group = 'All';
  const grid = h('div.grid.three');
  const search = h('input.input', { type: 'search', placeholder: `Search ${SCENES.length + PRESETS.length} scenes`, 'aria-label': 'Search scenes', oninput: () => draw() });
  const plain = () => ({ ...defaultProject(), layers: [], palette: activeCue(app.project, app.time).to.palette, format: 'facebook_portrait' });
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const cards = [];
    if (group !== 'Classics') {
      for (const s of SCENES) {
        if ((group !== 'All' && s.group !== group) || !`${s.name} ${s.tags} ${s.group}`.toLowerCase().includes(q)) continue;
        cards.push([s.id, card(s.name, () => ({ ...plain(), scene: sceneRef(s.id), post: { ...DEFAULT_POST, ...s.post } }), () => app.actions.setScene(s.id), null, { ratio: '4 / 5' })]);
      }
    }
    if (group === 'Classics' || q) {
      for (const p of PRESETS) {
        const cat = CATEGORIES.find((c) => c.id === p.category)?.name || '';
        if (!`${p.name} ${cat} ${p.engine}`.toLowerCase().includes(q)) continue;
        cards.push([`classic:${p.id}`, card(p.name, () => ({ ...plain(), scene: sceneRef(`classic:${p.id}`), palette: { id: p.palette } }), () => app.actions.setScene(`classic:${p.id}`, { id: p.palette }), null, { ratio: '4 / 5' })]);
      }
    }
    grid.replaceChildren(...cards.map(([id, c]) => {
      c.dataset.scene = id;
      return c;
    }));
    if (!cards.length) grid.append(h('p.muted.span', null, 'No scene matches that search.'));
    el.sync();
  };
  const el = h('div.panel-body', null, search, chips([['All', 'All'], ...SCENE_GROUPS.map((g) => [g, g]), ['Classics', `Classics ${PRESETS.length}`]], () => group, (v) => { group = v; draw(); }), grid);
  let pal = JSON.stringify(plain().palette);
  el.sync = () => {
    const cur = activeCue(app.project, app.time).to;
    const p = JSON.stringify(cur.palette);
    if (p !== pal) {
      pal = p;
      draw();
      return;
    }
    for (const c of grid.children) if (c.dataset.scene) c.setAttribute('aria-pressed', String(c.dataset.scene === cur.scene.id));
  };
  draw();
  return el;
}

/* ----------------------------------------------------------------- elements */

function elementsPanel(app) {
  return h('div.panel-body', null, LAYER_GROUPS.map((g) => section(g, null, h('div.tiles', null,
    LAYER_TYPES.filter((t) => t.group === g).map((t) => h('button.tile', { type: 'button', onclick: () => app.actions.addLayer(t.type) }, icon(t.type), h('span', null, t.name)))))));
}

/* ------------------------------------------------------------------- layers */

function layersPanel(app) {
  const list = h('ol.layer-list');
  const el = h('div.panel-body', null, list, button('Add element', { class: 'wide', onclick: () => app.openPanel('elements') }, 'plus'));
  let drag = null;
  el.sync = () => {
    if (drag) return;
    const { layers } = app.project;
    const rows = [...layers].reverse().map((l) => {
      const row = h('li', { dataset: { id: l.id }, 'aria-selected': String(l.id === app.store.selection), class: l.hidden ? 'off' : null },
        h('button.layer-main', { type: 'button', onclick: () => app.store.select(l.id), ondblclick: () => rename(row, l) }, icon(l.type), h('span', null, l.name, h('small', null, l.bindings.length ? `${l.bindings.length} ${l.bindings.length > 1 ? 'reactions' : 'reaction'}` : layerType(l.type).name))),
        iconButton(l.hidden ? 'eyeOff' : 'eye', l.hidden ? 'Show' : 'Hide', () => app.actions.updateLayer(l.id, { hidden: !l.hidden })),
        iconButton(l.locked ? 'lock' : 'unlock', l.locked ? 'Unlock' : 'Lock', () => app.actions.updateLayer(l.id, { locked: !l.locked })));
      row.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.icon-btn, input') || e.button) return;
        const y0 = e.clientY;
        let on = false;
        const move = (ev) => {
          if (!on && Math.abs(ev.clientY - y0) < 6) return;
          if (!on) {
            on = true;
            drag = row;
            row.classList.add('dragging');
            row.setPointerCapture(e.pointerId);
          }
          const over = [...list.children].find((r) => r !== row && ev.clientY > r.getBoundingClientRect().top && ev.clientY < r.getBoundingClientRect().bottom);
          if (over) {
            const b = over.getBoundingClientRect();
            list.insertBefore(row, ev.clientY > b.top + b.height / 2 ? over.nextSibling : over);
          }
        };
        const up = () => {
          removeEventListener('pointermove', move);
          removeEventListener('pointerup', up);
          removeEventListener('pointercancel', up);
          drag = null;
          if (!on) return;
          const order = [...list.children].map((r) => r.dataset.id).reverse();
          app.store.commit((p) => { p.layers.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)); });
          app.store.select(l.id);
        };
        addEventListener('pointermove', move);
        addEventListener('pointerup', up);
        addEventListener('pointercancel', up);
      });
      return row;
    });
    list.replaceChildren(...rows, h('li.fixed', { 'aria-selected': String(!app.store.selection) }, h('button.layer-main', { type: 'button', onclick: () => { app.store.select(null); app.openInspector(); } }, icon('scenes'), h('span', null, 'Scene', h('small', null, 'Background')))));
  };
  const rename = (row, l) => {
    const input = h('input.input', { type: 'text', value: l.name, maxLength: 60, 'aria-label': 'Layer name' });
    input.value = l.name;
    const done = () => app.actions.updateLayer(l.id, { name: input.value.trim() || l.name });
    input.addEventListener('blur', done, { once: true });
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') input.blur();
    });
    row.querySelector('.layer-main').replaceWith(input);
    input.select();
  };
  el.sync();
  return el;
}

/* --------------------------------------------------------------------- song */

function songPanel(app) {
  const { engine, store } = app;
  const el = h('div.panel-body');
  const text = (label, key, ph) => {
    const input = h('input.input', { type: 'text', placeholder: ph, maxLength: 160, oninput: () => store.commit((p) => { p.meta[key] = input.value; }, `meta${key}`) });
    input.value = store.project.meta[key];
    input.sync = () => {
      if (document.activeElement !== input) input.value = store.project.meta[key];
      input.placeholder = engine.track?.[key] || ph;
    };
    input.sync();
    return h('label.field', null, h('span.field-label', null, label), input);
  };
  const profile = h('div');
  const art = h('div');
  const lyrics = h('div');
  const source = h('div');
  const drawSource = () => source.replaceChildren(
    h('div.song-now', null,
      h('button.art', { type: 'button', 'aria-label': 'Add artwork', onclick: () => app.actions.pickArtwork() }, app.project.artwork ? h('img', { src: app.project.assets[app.project.artwork], alt: '' }) : icon('image')),
      h('div', null, h('b', null, engine.isLive ? 'Live input' : engine.track?.title || 'No song yet'), h('small', null, engine.isLive ? 'Microphone or line in' : engine.track ? `${engine.track.artist ? `${engine.track.artist} · ` : ''}${time(engine.track.duration)}` : 'MP3, WAV, M4A, FLAC, OGG'))),
    h('div.row-btns', null,
      button(engine.track ? 'Replace song' : 'Choose a song', { kind: engine.track ? 'soft' : 'primary', onclick: () => app.actions.pickSong() }, 'upload'),
      engine.track ? null : button('Try the demo', { onclick: () => app.actions.loadDemo() }, 'demo'),
      button(engine.isLive ? 'Stop live' : 'Go live', { 'aria-pressed': String(engine.isLive), onclick: () => app.actions.toggleMic() }, 'mic')));
  const drawProfile = () => {
    const a = engine.track?.analysis;
    if (!a) {
      profile.replaceChildren(engine.track ? h('p.muted', null, 'Listening to your song…') : '');
      return;
    }
    const p = a.profile;
    profile.replaceChildren(
      h('dl.stats', null, [['Tempo', `${Math.round(p.bpm)} BPM`], ['Key', p.key.includes(p.mode) ? p.key : `${p.key} ${p.mode}`], ['Feel', p.character]].map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))),
      h('p.muted.fine', null, 'Tempo and key are estimates.'),
      h('div.row-btns', null, [15, 30, 60].filter((n) => p.drops?.[n] && n < p.duration).map((n) => h('button.chip', {
        type: 'button', onclick: () => {
          const d = p.drops[n];
          const start = typeof d === 'number' ? d : d.start;
          app.setClip(start, Math.min(p.duration, start + n));
          engine.seek(start);
          engine.play();
        },
      }, icon('drop'), `Best ${n} s`))));
  };
  const drawArt = () => art.replaceChildren(h('div.row-btns', null,
    button(app.project.artwork ? 'Replace artwork' : 'Add artwork', { onclick: () => app.actions.pickArtwork() }, 'image'),
    app.project.artwork ? button('Use its colours', { onclick: () => app.actions.paletteFromArtwork() }) : null,
    app.project.artwork ? iconButton('trash', 'Remove artwork', () => store.commit((p) => { p.artwork = ''; })) : null));

  /* Lyrics: paste, then tap once per line while the song plays. */
  let tap = null;
  const drawLyrics = () => {
    const layer = app.project.layers.find((l) => l.type === 'lyrics');
    if (!layer) {
      lyrics.replaceChildren(h('p.muted', null, 'Paste words, then tap along to time each line.'), button('Add lyrics', { onclick: () => app.actions.addLayer('lyrics') }, 'plus'));
      return;
    }
    if (tap) {
      const next = tap.lines[tap.i];
      lyrics.replaceChildren(
        h('p.tap-line', null, next || 'All lines timed'),
        next && tap.lines[tap.i + 1] ? h('p.muted', null, tap.lines[tap.i + 1]) : null,
        h('button.btn.btn-primary.wide.tap', { type: 'button', onpointerdown: (e) => { e.preventDefault(); tapNow(); }, onclick: (e) => { if (e.detail === 0) tapNow(); } }, next ? 'Tap when this line starts' : 'Finish'),
        h('div.row-btns', null, h('small.muted', null, `${Math.min(tap.i, tap.lines.length)} of ${tap.lines.length}`), button('Stop', { onclick: finish })));
      return;
    }
    const area = h('textarea.input', { rows: 7, spellcheck: false, 'aria-label': 'Lyrics', oninput: () => app.actions.updateLayer(layer.id, { text: area.value }, 'lyrics') });
    area.value = layer.text;
    const timed = parseLyrics(layer.text, engine.duration || 180).timed;
    lyrics.replaceChildren(area, h('p.muted.fine', null, timed ? 'Lines are timed. LRC timestamps can be edited above.' : 'Lines are spread evenly until you time them. LRC files work too.'),
      h('div.row-btns', null, button('Tap to sync', { disabled: !engine.track, onclick: () => start(layer) }, 'target'), button('Import .lrc', { onclick: () => app.actions.pickLyrics(layer.id) }, 'upload')));
  };
  const start = (layer) => {
    const lines = parseLyrics(layer.text).lines.map((l) => l.text).filter(Boolean);
    if (!lines.length) return;
    tap = { id: layer.id, lines, i: 0, times: [] };
    engine.seek(app.clip?.start || 0);
    engine.play();
    drawLyrics();
  };
  const tapNow = () => {
    if (tap.i < tap.lines.length) {
      tap.times.push(Math.max(0, engine.currentTime - 0.12));
      tap.i++;
    }
    if (tap.i >= tap.lines.length) finish();
    else drawLyrics();
  };
  const finish = () => {
    const { id, lines, times } = tap;
    tap = null;
    if (times.length) {
      const stamp = (t) => `[${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}]`;
      const gap = times.length > 1 ? (times[times.length - 1] - times[0]) / (times.length - 1) : 4;
      const all = lines.map((l, i) => `${stamp(times[i] ?? times[times.length - 1] + gap * (i - times.length + 1))} ${l}`);
      app.actions.updateLayer(id, { text: all.join('\n') });
      toast(times.length === lines.length ? 'Every line is timed' : `Timed ${times.length} lines, the rest are estimated`);
    }
    drawLyrics();
  };

  const title = text('Title', 'title', 'Song title');
  const artist = text('Artist', 'artist', 'Artist name');
  const gain = slider({ label: 'Sensitivity', get: () => app.project.gain, set: (v) => store.commit((p) => { p.gain = v; }, 'gain'), min: 0.3, max: 2, reset: 1, format: (v) => `${Math.round(v * 100)}%` });
  el.append(source, profile, section('Details', null, title, artist, art), section('Lyrics', null, lyrics), section('Response', null, gain));
  let key = '';
  el.sync = (force) => {
    title.querySelector('input').sync();
    artist.querySelector('input').sync();
    gain.sync();
    const l = app.project.layers.find((x) => x.type === 'lyrics');
    const k = `${engine.track?.title}|${Boolean(engine.track?.analysis)}|${engine.isLive}|${app.project.artwork}|${l?.id}|${document.activeElement?.closest?.('.panel-body') === el ? '' : l?.text}`;
    if (k === key && !force) return;
    key = k;
    drawSource();
    drawProfile();
    drawArt();
    if (!tap && !lyrics.contains(document.activeElement)) drawLyrics();
  };
  el.sync(true);
  return el;
}

const BUILD = { looks: looksPanel, create: createPanel, templates: templatesPanel, scenes: scenesPanel, elements: elementsPanel, layers: layersPanel, song: songPanel };

export function buildPanel(app, id) {
  return BUILD[id](app);
}
