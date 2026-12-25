/**
 * MUSICA | Inspector
 * Everything adjustable about the selected layer, or about the scene when nothing
 * is selected.
 */

import { button, h, icon, iconButton, menu, section, segmented, select, slider, time } from './ui.js';
import { SOURCES } from './analysis.js';
import { BLENDS, FONTS, LAYER_TARGETS, SCENE_TARGETS, fontString, layerType } from './layers.js';
import { PALETTES, resolveColor, resolvePalette } from './palettes.js';
import { activeCue, sceneName } from './renderer.js';
import { DEFAULT_POST, isClassic, sceneRef } from './project.js';
import { sceneById } from './scenes.js';
import { SIGNAL_COLORS } from './graph.js';

const pct = (v) => Math.round(v * 100);
const swatch = (p) => h('span.swatch', { style: { background: p.bg } }, p.colors.map((c) => h('i', { style: { background: c } })));

export class Inspector {
  constructor(app, root) {
    this.app = app;
    this.root = root;
    this.syncs = [];
    const go = () => this.sync();
    app.store.addEventListener('change', go);
    app.store.addEventListener('select', go);
  }

  /** The scene being edited is the one on screen: the active cue, or the base scene. */
  look() {
    return activeCue(this.app.project, this.app.time);
  }

  _key() {
    const l = this.app.store.selected;
    if (l) return `L${l.id}|${l.type}|${l.style}|${l.bindings.map((b) => b.source + b.target).join()}|${l.image}|${l.locked}`;
    const c = this.look();
    const p = this.app.project;
    return `S${c.index}|${c.to.scene.id}|${c.to.palette.id}|${p.bindings.map((b) => b.source + b.target).join()}|${p.artwork}`;
  }

  sync(force = false) {
    const key = this._key();
    if (key !== this.key || force) {
      this.key = key;
      this.build();
    } else for (const s of this.syncs) s();
  }

  _add(...els) {
    for (const e of els) if (e?.sync) this.syncs.push(e.sync);
    return els;
  }

  build() {
    const top = this.root.scrollTop;
    this.syncs = [];
    const l = this.app.store.selected;
    this.root.replaceChildren(...(l ? this._layer(l) : this._scene()).filter(Boolean));
    this.root.scrollTop = this.last === (l?.id || 'scene') ? top : 0;
    this.last = l?.id || 'scene';
  }

  focusText() {
    const t = this.root.querySelector('textarea, input[type=text]');
    t?.focus();
    t?.select();
  }

  /* ------------------------------------------------------------------- scene */

  _scene() {
    const { app } = this;
    const cur = this.look();
    const at = () => this.look().to;
    const commit = (fn, key) => app.store.commit((p) => fn(activeCue(p, app.time).to, p), key);
    const scene = (label, k, o = {}) => this._add(slider({ label, get: () => at().scene[k], set: (v) => commit((c) => { c.scene[k] = v; }, `s${k}`), ...o }))[0];
    const def = sceneById(cur.to.scene.id);
    const params = def ? def.params.map((name, i) => name && this._add(slider({
      label: name, get: () => at().scene.values[i], set: (v) => commit((c) => { c.scene.values[i] = v; }, `v${i}`), reset: def.values[i],
    }))[0]) : [this._add(slider({ label: 'Density', get: () => at().scene.values[0], set: (v) => commit((c) => { c.scene.values[0] = v; }, 'v0'), reset: 0.5 }))[0]];
    const post = (label, k, o = {}) => this._add(slider({ label, get: () => app.project.post[k], set: (v) => app.store.commit((p) => { p.post[k] = v; }, `p${k}`), reset: DEFAULT_POST[k], ...o }))[0];
    const cueLine = app.engine.track && app.project.cues.length ? h('p.cue-note', null, icon('cue'), cur.index < 0 ? 'Opening scene' : `Scene from ${time(cur.to.t)}`) : null;
    return [
      h('header.insp-head', null, icon('scenes'), h('span', null, h('b', null, sceneName(cur.to.scene.id)), h('small', null, isClassic(cur.to.scene.id) ? 'Classic scene' : def?.group)),
        iconButton('shuffle', 'Vary this scene', () => commit((c) => {
          c.scene.values = c.scene.values.map(() => 0.08 + Math.random() * 0.84);
          c.scene.seed = Math.floor(Math.random() * 9999);
        })),
        iconButton('rotate', 'Reset scene', () => commit((c) => { c.scene = sceneRef(c.scene.id); })),
        button('Change', { onclick: () => app.openPanel('scenes') })),
      cueLine,
      section('Shape', null, params, scene('Speed', 'speed', { max: 2.5, reset: 1, format: (v) => `${v.toFixed(2)}×` })),
      this._palette(cur, commit),
      section('Reactions', iconButton('plus', 'Add reaction', (e) => this._addReaction(e.currentTarget, null, SCENE_TARGETS)), this._reactions(null, SCENE_TARGETS)),
      section('Camera', null,
        scene('Zoom', 'zoom', { min: 0.4, max: 2.5, reset: 1, format: (v) => `${v.toFixed(2)}×` }), scene('Rotation', 'rotate', { min: -180, max: 180, step: 1, reset: 0, format: (v) => `${Math.round(v)}°` }),
        def?.points ? null : h('div.field', null, h('span.field-label', null, 'Symmetry'), this._add(segmented([[0, 'Off'], [1, 'Mirror'], [3, '3'], [4, '4'], [6, '6'], [8, '8']], () => at().scene.symmetry, (v) => commit((c) => { c.scene.symmetry = Number(v); }), { label: 'Symmetry' }))[0]),
        scene('Dim behind layers', 'dim', { reset: 0 })),
      section('Finish', iconButton('rotate', 'Reset finish', () => app.store.commit((p) => { p.post = { ...DEFAULT_POST }; })),
        post('Bloom', 'bloom'), post('Trails', 'trail'), post('Vignette', 'vignette'), post('Grain', 'grain'), post('Aberration', 'chroma'),
        post('Exposure', 'exposure', { min: 0.4, max: 1.8 }), post('Contrast', 'contrast', { min: 0.6, max: 1.6 }), post('Saturation', 'saturation', { max: 2 }), post('Hue', 'hue', { min: -180, max: 180, step: 1, format: (v) => `${Math.round(v)}°` })),
      app.project.cues.length ? section('Transitions', null, this._add(slider({ label: 'Crossfade', get: () => app.project.crossfade, set: (v) => app.store.commit((p) => { p.crossfade = v; }, 'xf'), max: 4, step: 0.1, reset: 0.8, format: (v) => `${v.toFixed(1)} s` }))) : null,
    ];
  }

  _palette(cur, commit) {
    const { app } = this;
    const ref = cur.to.palette;
    const now = resolvePalette(ref);
    const toCustom = (c) => {
      const p = resolvePalette(c.palette);
      c.palette = { id: 'custom', bg: p.bg, colors: [...p.colors] };
      return c.palette;
    };
    const edit = (label, get, set) => {
      const input = h('input', { type: 'color', 'aria-label': label, oninput: () => commit((c) => set(toCustom(c), input.value), `pal${label}`) });
      input.value = get();
      input.sync = () => { input.value = get(); };
      this.syncs.push(input.sync);
      return h('label.color-dot', { title: label }, input);
    };
    const p = () => resolvePalette(this.look().to.palette);
    const all = Object.entries(PALETTES);
    const btn = ([id, x]) => h('button.pal', { type: 'button', title: x.name, 'aria-label': `${x.name} palette`, 'aria-pressed': String(ref.id === id), onclick: () => app.actions.setPalette({ id }) }, swatch(x));
    return section('Colours', iconButton('shuffle', 'Random palette', () => app.actions.setPalette({ id: all[Math.floor(Math.random() * all.length)][0] })),
      h('div.pal-edit', null, h('b', null, now.name), edit('Background', () => p().bg, (c, v) => { c.bg = v; }), [0, 1, 2, 3].map((i) => edit(`Colour ${i + 1}`, () => p().colors[i], (c, v) => { c.colors[i] = v; }))),
      h('div.pal-grid', null, all.slice(0, 18).map(btn)),
      h('details', { open: all.slice(18).some(([id]) => id === ref.id) }, h('summary', null, 'Classic palettes'), h('div.pal-grid', null, all.slice(18).map(btn))),
      app.project.artwork ? button('From artwork', { class: 'wide', onclick: () => app.actions.paletteFromArtwork() }, 'image') : null);
  }

  /* ------------------------------------------------------------------- layer */

  _layer(l) {
    const { app } = this;
    const def = layerType(l.type);
    const get = () => app.store.selected || l;
    const set = (patch, key) => app.actions.updateLayer(l.id, patch, key);
    const sl = (label, k, o = {}) => this._add(slider({ label, get: () => get()[k], set: (v) => set({ [k]: v }, `l${k}`), ...o }))[0];
    const color = (label, k) => {
      const tokens = ['fg', 'c1', 'c2', 'c3', 'c4', 'bg'];
      const names = { fg: 'Text colour', c1: 'Colour 1', c2: 'Colour 2', c3: 'Colour 3', c4: 'Colour 4', bg: 'Background' };
      const dots = tokens.map((t) => h('button.dot', { type: 'button', title: names[t], 'aria-label': `${label}: ${names[t]}`, dataset: { t }, onclick: () => set({ [k]: t }) }));
      const custom = h('input', { type: 'color', 'aria-label': `${label}: custom`, oninput: () => set({ [k]: custom.value }, `c${k}`) });
      const wrap = h('label.color-dot', { title: 'Custom' }, custom);
      const el = h('div.field.colors', null, h('span.field-label', null, label), h('div', null, dots, wrap));
      el.sync = () => {
        const v = get()[k];
        const cur = resolvePalette(this.look().to.palette);
        for (const d of dots) {
          d.style.background = resolveColor(d.dataset.t, cur);
          d.setAttribute('aria-pressed', String(d.dataset.t === v));
        }
        custom.value = resolveColor(v, cur);
        wrap.classList.toggle('on', v.startsWith('#'));
      };
      el.sync();
      return this._add(el)[0];
    };
    const out = [
      h('header.insp-head', null, icon(l.type), h('span', null, h('b', null, l.name), l.name !== def.name && h('small', null, def.name)),
        iconButton('copy', 'Duplicate', () => app.actions.duplicate()), iconButton('trash', 'Delete', () => app.actions.remove())),
      l.locked ? h('p.cue-note', null, icon('lock'), 'Position is locked') : null,
    ];

    if (def.text) {
      const auto = def.text === 'auto';
      const area = h('textarea.input', {
        rows: def.text === 'lyrics' ? 6 : 2, 'aria-label': 'Text', placeholder: auto || l.type === 'kinetic_text' ? app.project.meta.title || app.engine.track?.title || 'Song title' : 'Text',
        oninput: () => set({ text: area.value }, 'text'), onkeydown: (e) => e.stopPropagation(),
      });
      area.value = l.text;
      area.sync = () => { if (document.activeElement !== area) area.value = get().text; };
      this._add(area);
      const fonts = h('div.fonts', { role: 'radiogroup', 'aria-label': 'Font' }, Object.entries(FONTS).map(([id, f]) => h('button', { type: 'button', role: 'radio', title: f.name, 'aria-label': f.name, dataset: { f: id }, style: { font: fontString(id, 19) }, onclick: () => set({ font: id }) }, 'Ag')));
      fonts.sync = () => { for (const b of fonts.children) b.setAttribute('aria-checked', String(b.dataset.f === get().font)); };
      fonts.sync();
      this._add(fonts);
      out.push(section('Text', null, area, auto ? h('p.muted.fine', null, 'Leave empty to use the song title.') : null,
        def.text === 'lyrics' ? button('Time the lines', { class: 'wide', onclick: () => app.openPanel('song') }, 'target') : null, fonts,
        this._add(segmented([['left', 'Left'], ['center', 'Centre'], ['right', 'Right']], () => get().align, (v) => set({ align: v }), { label: 'Alignment' }))[0]));
    }
    if (def.media) {
      const own = def.media === 'own';
      out.push(section(own ? 'Image' : 'Artwork', null, button(own ? (l.image ? 'Replace image' : 'Choose image') : app.project.artwork ? 'Replace artwork' : 'Add artwork', { kind: (own ? l.image : app.project.artwork) ? 'soft' : 'primary', class: 'wide', onclick: () => (own ? app.actions.pickImage(l.id) : app.actions.pickArtwork()) }, 'image')));
    }
    const uses = !['image'].includes(l.type);
    out.push(section('Style', null,
      this._add(segmented(def.styles, () => get().style, (v) => set({ style: v }), { label: 'Style', wrap: true }))[0],
      uses && l.type !== 'cover_card' ? color('Main', 'color') : null, uses ? color('Accent', 'accent') : null,
      def.detail ? sl(def.detail, 'detail', { reset: def.defaults.detail ?? 0.5 }) : null,
      ['bars', 'radial_ring', 'waveform', 'particles', 'orb', 'fluid_aura', 'kinetic_text', 'chrome_ribbon', 'neural_mesh', 'orbital_constellation', 'prism_halo', 'shockwave_ring'].includes(l.type) ? sl('Response', 'intensity', { max: 2, reset: 1 }) : null,
      sl('Opacity', 'opacity', { reset: 1 }),
      def.group === 'Text' ? sl('Legibility shade', 'shade', { reset: 0.35 }) : null,
      h('div.field.inline', null, h('span.field-label', null, 'Blend'), this._add(select(BLENDS, () => get().blend, (v) => set({ blend: v }), 'Blend mode'))[0])));
    out.push(section('Reactions', iconButton('plus', 'Add reaction', (e) => this._addReaction(e.currentTarget, l.id, LAYER_TARGETS)), this._reactions(l.id, LAYER_TARGETS)));

    const n = (label, k, scale, digits = 1) => {
      const input = h('input.input.num', { type: 'number', step: digits ? '0.5' : '1', 'aria-label': label, onchange: () => { if (Number.isFinite(input.valueAsNumber)) set({ [k]: input.valueAsNumber / scale }); } });
      input.sync = () => { if (document.activeElement !== input) input.value = (get()[k] * scale).toFixed(digits).replace(/\.0$/, ''); };
      input.sync();
      this._add(input);
      return h('label.num-field', null, h('span', null, label), input);
    };
    out.push(section('Position', null,
      h('div.nums', null, n('X %', 'x', 100), n('Y %', 'y', 100), n('W %', 'w', 100), n('H %', 'h', 100), n('Angle', 'rotation', 1, 0)),
      h('div.row-btns', null, button('Centre', { onclick: () => set({ x: 0.5, y: 0.5 }) }), button('Fill width', { onclick: () => set({ x: 0.5, w: 0.9 }) }), button('Full frame', { onclick: () => set({ x: 0.5, y: 0.5, w: 1, h: 1, rotation: 0 }) }))));
    return out;
  }

  /* --------------------------------------------------------------- reactions */

  _reactions(id, targets) {
    const { app } = this;
    const list = () => (id ? app.project.layers.find((l) => l.id === id)?.bindings : app.project.bindings) || [];
    const rows = list().map((b, i) => {
      const up = (patch, key = null) => app.actions.updateBinding(id, i, patch, key);
      const more = iconButton('more', 'Reaction options', (e) => menu(e.currentTarget, [
        { icon: 'check', label: list()[i]?.invert ? 'Stop inverting' : 'Invert', onclick: () => up({ invert: !list()[i].invert }) },
        { icon: 'waveform', label: 'Snappy', onclick: () => up({ smooth: 0.08 }) },
        { icon: 'mid', label: 'Smooth', onclick: () => up({ smooth: 0.4 }) },
        { icon: 'fluid_aura', label: 'Very smooth', onclick: () => up({ smooth: 0.8 }) },
        null,
        { icon: 'trash', label: 'Remove', danger: true, onclick: () => app.actions.removeBinding(id, i) },
      ], { align: 'end' }));
      return h('div.reaction', { style: { '--c': SIGNAL_COLORS[b.source] } },
        h('div', null, h('i.sig'), select(SOURCES.map((s) => [s.id, s.name]), () => list()[i]?.source, (v) => up({ source: v }), 'Signal'), h('span', null, '→'), select(targets.map((t) => [t.id, t.name]), () => list()[i]?.target, (v) => up({ target: v }), 'Moves'), more),
        this._add(slider({ label: `Amount${b.invert ? ', inverted' : ''}`, get: () => list()[i]?.amount ?? 0, set: (v) => up({ amount: v }, `b${id}${i}`), max: 1.5, reset: 0.6, format: pct }))[0]);
    });
    return rows.length ? h('div.reactions', null, rows) : h('p.muted', null, 'Nothing yet. Add one to make this move with the music.');
  }

  _addReaction(anchor, id, targets) {
    menu(anchor, SOURCES.map((s) => ({
      icon: s.id, label: s.name, onclick: () => {
        const have = (id ? this.app.store.selected.bindings : this.app.project.bindings).map((b) => b.target);
        this.app.actions.addBinding(id, { source: s.id, target: targets.find((t) => !have.includes(t.id))?.id || targets[0].id, amount: 0.5, invert: false, smooth: 0.3 });
      },
    })), { align: 'end' });
  }
}

