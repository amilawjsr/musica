/**
 * MUSICA | Patch view
 * The same project shown as wiring: song signals on the left, everything they move
 * on the right. Every edit is live; there is nothing to compile.
 */

import { h, icon, iconButton, menu, popover, slider, toggle } from './ui.js';
import { SOURCES } from './analysis.js';
import { LAYER_GROUPS, LAYER_TARGETS, LAYER_TYPES, SCENE_TARGETS } from './layers.js';
import { activeCue, sceneName } from './renderer.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const NODE_W = 184;
const HEAD = 42;
const ROW = 26;
export const SIGNAL_COLORS = {
  beat: '#ff6b5e', subBass: '#ff9446', bass: '#f5bd3d', mid: '#8ccf4d', high: '#35c9a5', energy: '#3fb6e8', transient: '#6f8cff', pitch: '#a87bff', centroid: '#e070d8', spread: '#f0709a',
};

export class Graph {
  constructor(app, root) {
    this.app = app;
    this.root = root;
    this.view = { x: 0, y: 0, z: 1 };
    this.pointers = new Map();
    this.gesture = null;
    this.armed = null;
    this.wires = [];
    this.nodes = new Map();
    this.fresh = true;

    this.world = h('div.graph-world');
    this.svg = document.createElementNS(NS, 'svg');
    this.svg.classList.add('wires');
    this.world.append(this.svg);
    this.map = h('canvas.minimap', { width: 300, height: 200, 'aria-hidden': 'true' });
    this.hint = h('div.graph-hint', { role: 'status' });
    this.tools = h('div.graph-tools', { role: 'toolbar', 'aria-label': 'Patch tools' },
      iconButton('plus', 'Add element', (e) => this.addMenu(e.currentTarget)),
      iconButton('automap', 'Auto-wire to this song', () => app.actions.autoWire()),
      iconButton('layout', 'Tidy up', () => this.tidy()),
      iconButton('clear', 'Remove all wires', () => app.actions.clearWires()),
      iconButton('fit', 'Fit to screen', () => this.fit()));
    root.append(this.world, this.map, this.hint, this.tools);
    this._events();
    app.store.addEventListener('change', () => this.sync());
    app.store.addEventListener('select', () => this._select());
    new ResizeObserver(() => { if (this.visible) this._drawMap(); }).observe(root);
  }

  get visible() { return !this.root.hidden; }

  show() {
    this.sync();
    if (this.fresh) {
      this.fresh = false;
      this.fit();
    }
  }

  /* ------------------------------------------------------------------ layout */

  _defaults() {
    const pos = { song: { x: 0, y: 0 }, scene: { x: 380, y: 0 } };
    const layers = this.app.project.layers;
    const sceneH = HEAD + SCENE_TARGETS.length * ROW + 10;
    const layerH = HEAD + LAYER_TARGETS.length * ROW + 10;
    // Columns of two: scene first, then layers from the front.
    layers.forEach((l, i) => {
      const slot = i + 1;
      const col = Math.floor(slot / 2);
      pos[l.id] = { x: 380 + col * (NODE_W + 56), y: slot % 2 ? sceneH + 32 : 0 };
      if (col > 0 && slot % 2) pos[l.id].y = layerH + 32;
    });
    return pos;
  }

  tidy() {
    this.app.store.commit((p) => { p.nodes = {}; });
    this.fit();
  }

  _pos(id) {
    return this.app.project.nodes[id] || this._auto[id] || { x: 0, y: 0 };
  }

  fit() {
    const { w, h: H } = { w: this.root.clientWidth, h: this.root.clientHeight };
    if (!w) return;
    const b = this._bounds();
    const small = w < 600;
    // Keep clear of the toolbar and the floating preview. Phones start on Song and Scene at a readable size.
    const top = small ? 150 : 56;
    const right = small ? 0 : 172;
    const span = small ? Math.min(b.w, 380 + NODE_W) : b.w;
    const z = clamp(Math.min((w - right - 40) / span, small ? 1 : (H - top - 24) / b.h), 0.3, 1.1);
    this.view = { z, x: small ? 20 - b.x * z : (w - right - b.w * z) / 2 - b.x * z, y: small ? top - b.y * z : top + (H - top - b.h * z) / 2 - b.y * z };
    this._apply();
  }

  _bounds() {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [id, n] of this.nodes) {
      const p = this._pos(id);
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x + NODE_W);
      y1 = Math.max(y1, p.y + n.height);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  _apply() {
    const { x, y, z } = this.view;
    this.world.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
    this.root.style.backgroundPosition = `${x}px ${y}px`;
    this.root.style.backgroundSize = `${24 * z}px ${24 * z}px`;
    this._drawMap();
  }

  zoomTo(z, cx, cy) {
    z = clamp(z, 0.2, 2.2);
    const v = this.view;
    v.x = cx - ((cx - v.x) * z) / v.z;
    v.y = cy - ((cy - v.y) * z) / v.z;
    v.z = z;
    this._apply();
  }

  /* -------------------------------------------------------------------- build */

  sync() {
    if (!this.visible) return;
    const p = this.app.project;
    this._auto = this._defaults();
    const cue = activeCue(p, this.app.time);
    const want = new Map([
      ['song', { key: 'song', make: () => this._songNode() }],
      ['scene', { key: `scene${cue.to.scene.id}`, make: () => this._node('scene', 'scenes', 'Scene', sceneName(cue.to.scene.id), SCENE_TARGETS) }],
      ...p.layers.map((l) => [l.id, { key: `${l.type}|${l.name}|${l.hidden}`, make: () => this._node(l.id, l.type, l.name, l.hidden ? 'Hidden' : '', LAYER_TARGETS) }]),
    ]);
    for (const [id, n] of this.nodes) {
      if (!want.has(id) || want.get(id).key !== n.key) {
        n.el.remove();
        this.nodes.delete(id);
      }
    }
    for (const [id, w] of want) {
      let n = this.nodes.get(id);
      if (!n) {
        n = w.make();
        n.key = w.key;
        this.nodes.set(id, n);
        this.world.append(n.el);
      }
      const pos = this._pos(id);
      n.el.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
    }
    this._select();
    this._buildWires();
    this._drawMap();
  }

  _songNode() {
    this.meters = {};
    const t = this.app.engine.track;
    const el = h('article.node.node-song', { dataset: { id: 'song' } },
      h('header', null, icon('song'), h('span', null, h('b', null, 'Song'), h('small', null, t ? t.title : this.app.engine.isLive ? 'Live input' : 'No song yet'))),
      SOURCES.map((s) => {
        const fill = h('i');
        this.meters[s.id] = fill;
        const port = h('button.port.out', { type: 'button', 'aria-label': `Wire from ${s.name}`, dataset: { source: s.id }, style: { '--c': SIGNAL_COLORS[s.id] } });
        return h('div.row', { title: s.hint || s.detail || null }, h('span', null, s.name), h('span.meter', { style: { '--c': SIGNAL_COLORS[s.id] } }, fill), port);
      }));
    return { el, height: HEAD + SOURCES.length * ROW + 10 };
  }

  _node(id, ic, name, sub, targets) {
    const el = h('article.node', { dataset: { id }, tabIndex: 0 },
      h('header', null, icon(ic), h('span', null, h('b', null, name), sub && h('small', null, sub))),
      targets.map((t) => h('div.row.in', { dataset: { target: t.id } },
        h('button.port.in', { type: 'button', 'aria-label': `Wire to ${name}, ${t.name}`, dataset: { node: id, target: t.id } }), h('span', null, t.name))));
    return { el, height: HEAD + targets.length * ROW + 10, targets };
  }

  bindingsOf(id) {
    return id === 'scene' ? this.app.project.bindings : this.app.project.layers.find((l) => l.id === id)?.bindings || [];
  }

  _portOut(source) {
    const p = this._pos('song');
    return { x: p.x + NODE_W, y: p.y + HEAD + (SOURCES.findIndex((s) => s.id === source) + 0.5) * ROW };
  }

  _portIn(id, target) {
    const p = this._pos(id);
    const list = id === 'scene' ? SCENE_TARGETS : LAYER_TARGETS;
    return { x: p.x, y: p.y + HEAD + (list.findIndex((t) => t.id === target) + 0.5) * ROW };
  }

  static curve(a, b) {
    const d = Math.max(40, Math.abs(b.x - a.x) * 0.48);
    return `M${a.x} ${a.y}C${a.x + d} ${a.y} ${b.x - d} ${b.y} ${b.x} ${b.y}`;
  }

  _buildWires() {
    const list = [];
    for (const id of ['scene', ...this.app.project.layers.map((l) => l.id)]) this.bindingsOf(id).forEach((b, i) => list.push({ id, i, b }));
    this.wires = list.map((w) => {
      const g = document.createElementNS(NS, 'g');
      g.classList.add('wire');
      g.style.setProperty('--c', SIGNAL_COLORS[w.b.source]);
      const d = Graph.curve(this._portOut(w.b.source), this._portIn(w.id, w.b.target));
      const mk = (cls) => {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('class', cls);
        p.setAttribute('d', d);
        g.append(p);
        return p;
      };
      const hit = mk('hit');
      const base = mk('base');
      const flow = mk('flow');
      hit.addEventListener('click', (e) => {
        e.stopPropagation();
        this.editWire(w.id, w.i, { x: e.clientX, y: e.clientY });
      });
      return { ...w, g, base, flow };
    });
    this.temp = document.createElementNS(NS, 'path');
    this.temp.setAttribute('class', 'temp');
    this.svg.replaceChildren(...this.wires.map((w) => w.g), this.temp);
    const used = new Set(this.wires.map((w) => `${w.id}/${w.b.target}`));
    const src = new Set(this.wires.map((w) => w.b.source));
    for (const el of this.world.querySelectorAll('.port.in')) {
      const k = `${el.dataset.node}/${el.dataset.target}`;
      const on = used.has(k);
      el.parentElement.classList.toggle('used', on);
      const w = on && this.wires.find((x) => `${x.id}/${x.b.target}` === k);
      el.style.setProperty('--c', w ? SIGNAL_COLORS[w.b.source] : '');
    }
    for (const el of this.world.querySelectorAll('.port.out')) el.classList.toggle('used', src.has(el.dataset.source));
  }

  _select() {
    for (const [id, n] of this.nodes) n.el.classList.toggle('selected', id === (this.app.store.selection || (this.sceneFocus ? 'scene' : null)));
  }

  /** Live meters and wire pulse; called once per frame while visible. */
  tick(sample) {
    if (!this.visible || !this.meters) return;
    for (const s of SOURCES) this.meters[s.id].style.transform = `scaleX(${clamp(sample[s.id] || 0, 0, 1).toFixed(3)})`;
    for (const w of this.wires) {
      let v = clamp(sample[w.b.source] || 0, 0, 1);
      if (w.b.invert) v = 1 - v;
      w.flow.style.opacity = (0.15 + v * 0.85).toFixed(2);
      w.flow.style.strokeWidth = (1.5 + v * w.b.amount * 6).toFixed(2);
    }
  }

  /* -------------------------------------------------------------------- edit */

  connect(source, id, target) {
    const name = SOURCES.find((s) => s.id === source).name;
    if (this.bindingsOf(id).some((b) => b.source === source && b.target === target)) return;
    this.app.actions.addBinding(id === 'scene' ? null : id, { source, target, amount: 0.6, invert: false, smooth: 0.3 });
    this._say(`${name} now drives ${target}`);
  }

  _say(text) {
    this.hint.textContent = text;
    this.hint.classList.add('show');
    clearTimeout(this._hintT);
    if (!this.armed) this._hintT = setTimeout(() => this.hint.classList.remove('show'), 2200);
  }

  editWire(id, i, at) {
    const b = () => this.bindingsOf(id)[i];
    if (!b()) return;
    const list = id === 'scene' ? SCENE_TARGETS : LAYER_TARGETS;
    const key = `wire${Date.now()}`;
    const set = (patch) => this.app.actions.updateBinding(id === 'scene' ? null : id, i, patch, key);
    const p = popover(at, h('div.wire-pop', null,
      h('b', null, `${SOURCES.find((s) => s.id === b().source).name} → ${list.find((t) => t.id === b().target).name}`),
      slider({ label: 'Amount', get: () => b()?.amount ?? 0, set: (v) => set({ amount: v }), max: 1.5, reset: 0.6 }),
      slider({ label: 'Smoothing', get: () => b()?.smooth ?? 0, set: (v) => set({ smooth: v }), reset: 0.3 }),
      toggle('Invert', () => b()?.invert, (v) => set({ invert: v })),
      h('button.btn.btn-soft.danger', { type: 'button', onclick: () => { p.close(); this.app.actions.removeBinding(id === 'scene' ? null : id, i); } }, icon('trash'), h('span', null, 'Remove wire'))));
  }

  addMenu(anchor, at = null) {
    const list = h('div.add-menu');
    const p = popover(anchor, list);
    const search = h('input.input', { type: 'search', placeholder: 'Search elements', 'aria-label': 'Search elements', oninput: () => draw() });
    const body = h('div.add-list');
    list.append(search, body);
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      body.replaceChildren(...LAYER_GROUPS.flatMap((g) => {
        const hits = LAYER_TYPES.filter((t) => t.group === g && t.name.toLowerCase().includes(q));
        return hits.length ? [h('h4', null, g), ...hits.map((t) => h('button', {
          type: 'button', onclick: () => {
            p.close();
            const id = this.app.actions.addLayer(t.type);
            if (at) this.app.store.commit((pr) => { pr.nodes[id] = { x: at.x - NODE_W / 2, y: at.y - 20 }; });
          },
        }, icon(t.type), h('span', null, t.name)))] : [];
      }));
    };
    draw();
    if (matchMedia('(hover: hover)').matches) search.focus();
  }

  /* -------------------------------------------------------------- interaction */

  _point(e) {
    const b = this.root.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }

  _toWorld(p) {
    return { x: (p.x - this.view.x) / this.view.z, y: (p.y - this.view.y) / this.view.z };
  }

  _portAt(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const row = el?.closest?.('.row.in');
    if (row && this.root.contains(row)) return row.querySelector('.port.in');
    return el?.closest?.('.port.out') || null;
  }

  _arm(source, port) {
    this._disarm();
    this.armed = source;
    port.classList.add('armed');
    this.root.classList.add('wiring');
    this._say(`Choose what ${SOURCES.find((s) => s.id === source).name} should move`);
  }

  _disarm() {
    this.armed = null;
    this.root.classList.remove('wiring');
    this.world.querySelectorAll('.armed').forEach((e) => e.classList.remove('armed'));
    this.hint.classList.remove('show');
  }

  _events() {
    const { root } = this;
    root.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.graph-tools, .minimap')) return;
      if (e.button === 2) return;
      const p = this._point(e);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.gesture = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), z0: this.view.z, last: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
        return;
      }
      const out = e.target.closest('.port.out') || e.target.closest('.node-song .row')?.querySelector('.port.out');
      if (out) {
        this.gesture = { type: 'wire', source: out.dataset.source, port: out, p0: p };
        capture(root, e);
        return;
      }
      if (e.target.closest('.port.in, .row.in')) {
        this.gesture = { type: 'port', el: (e.target.closest('.row.in') || e.target).querySelector('.port.in') || e.target, p0: p };
        return;
      }
      const node = e.target.closest('.node');
      if (node && e.button === 0) {
        const id = node.dataset.id;
        this.gesture = { type: 'node', id, p0: p, o: { ...this._pos(id) }, key: `node${Date.now()}` };
        capture(root, e);
        return;
      }
      if (e.target.closest('.wire')) return;
      this.gesture = { type: 'pan', p0: p, v0: { ...this.view } };
      capture(root, e);
      root.classList.add('panning');
    });
    root.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const p = this._point(e);
      this.pointers.set(e.pointerId, p);
      const g = this.gesture;
      if (!g) return;
      if (g.type === 'pinch' && this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        this.view.x += c.x - g.last.x;
        this.view.y += c.y - g.last.y;
        g.last = c;
        this.zoomTo((g.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / g.d0, c.x, c.y);
        return;
      }
      if (!g.moved && Math.hypot(p.x - g.p0.x, p.y - g.p0.y) < 4) return;
      g.moved = true;
      if (g.type === 'pan') {
        this.view.x = g.v0.x + p.x - g.p0.x;
        this.view.y = g.v0.y + p.y - g.p0.y;
        this._apply();
      } else if (g.type === 'node') {
        const snap = (v) => Math.round(v / 8) * 8;
        const pos = { x: snap(g.o.x + (p.x - g.p0.x) / this.view.z), y: snap(g.o.y + (p.y - g.p0.y) / this.view.z) };
        this.app.store.commit((pr) => { pr.nodes[g.id] = pos; }, g.key);
      } else if (g.type === 'wire') {
        root.classList.add('wiring');
        this.temp.style.setProperty('--c', SIGNAL_COLORS[g.source]);
        const port = this._portAt(e);
        const over = port?.classList.contains('in') ? port : null;
        const end = over ? this._portIn(over.dataset.node, over.dataset.target) : this._toWorld(p);
        this.temp.setAttribute('d', Graph.curve(this._portOut(g.source), end));
        this.world.querySelectorAll('.row.over').forEach((x) => x.classList.remove('over'));
        over?.parentElement.classList.add('over');
      }
    });
    const up = (e) => {
      this.pointers.delete(e.pointerId);
      const g = this.gesture;
      if (g?.type === 'pinch' && this.pointers.size) return;
      this.gesture = null;
      root.classList.remove('panning');
      if (!g || e.type === 'pointercancel') {
        this.temp?.removeAttribute('d');
        root.classList.remove('wiring');
        return;
      }
      if (g.type === 'wire') {
        this.temp.removeAttribute('d');
        root.classList.remove('wiring');
        this.world.querySelectorAll('.row.over').forEach((x) => x.classList.remove('over'));
        if (g.moved) {
          const port = this._portAt(e);
          if (port?.classList.contains('in')) this.connect(g.source, port.dataset.node, port.dataset.target);
          else {
            const node = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.node:not(.node-song)');
            if (node) this.connect(g.source, node.dataset.id, node.dataset.id === 'scene' ? 'zoom' : 'scale');
          }
        } else if (this.armed === g.source) this._disarm();
        else this._arm(g.source, g.port);
      } else if (g.type === 'port' && !g.moved) {
        const { node, target } = g.el.dataset;
        if (this.armed) {
          const s = this.armed;
          this._disarm();
          this.connect(s, node, target);
        } else {
          const i = this.bindingsOf(node).findIndex((b) => b.target === target);
          if (i >= 0) this.editWire(node, i, g.el);
          else this._pickSource(node, target, g.el);
        }
      } else if (g.type === 'node' && !g.moved) {
        if (g.id === 'scene' || g.id === 'song') {
          this.app.store.select(null);
          if (g.id === 'song') this.app.openPanel('song');
          else this.app.openInspector();
        } else this.app.store.select(g.id);
      } else if (g.type === 'pan' && !g.moved) {
        this._disarm();
        this.app.store.select(null);
      }
    };
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    root.addEventListener('wheel', (e) => {
      if (e.target.closest('.popover')) return;
      e.preventDefault();
      const p = this._point(e);
      if (e.ctrlKey || e.metaKey) this.zoomTo(this.view.z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.01)), p.x, p.y);
      else {
        this.view.x -= e.deltaX;
        this.view.y -= e.deltaY;
        this._apply();
      }
    }, { passive: false });
    root.addEventListener('dblclick', (e) => {
      if (e.target.closest('.node, .graph-tools, .minimap')) return;
      this.addMenu({ x: e.clientX, y: e.clientY }, this._toWorld(this._point(e)));
    });
    root.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const id = e.target.closest('.node')?.dataset.id;
      if (id && id !== 'song' && id !== 'scene') {
        this.app.store.select(id);
        menu({ x: e.clientX, y: e.clientY }, this.app.actions.layerMenu());
      } else if (!id) this.addMenu({ x: e.clientX, y: e.clientY }, this._toWorld(this._point(e)));
    });
    // Keyboard wiring: Enter on a port behaves like a tap.
    root.addEventListener('click', (e) => {
      if (e.detail !== 0) return;
      const port = e.target.closest('.port');
      if (!port) return;
      if (port.classList.contains('out')) this._arm(port.dataset.source, port);
      else if (this.armed) {
        const s = this.armed;
        this._disarm();
        this.connect(s, port.dataset.node, port.dataset.target);
      } else this._pickSource(port.dataset.node, port.dataset.target, port);
    });
    const jump = (e) => {
      const b = this.map.getBoundingClientRect();
      const m = this._mapT;
      if (!m) return;
      const wx = (((e.clientX - b.left) / b.width) * this.map.width - m.ox) / m.k;
      const wy = (((e.clientY - b.top) / b.height) * this.map.height - m.oy) / m.k;
      this.view.x = root.clientWidth / 2 - wx * this.view.z;
      this.view.y = root.clientHeight / 2 - wy * this.view.z;
      this._apply();
    };
    this.map.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      capture(this.map, e);
      jump(e);
    });
    this.map.addEventListener('pointermove', (e) => e.buttons && jump(e));
  }

  _pickSource(id, target, anchor) {
    menu(anchor, SOURCES.map((s) => ({ icon: s.id, label: s.name, onclick: () => this.connect(s.id, id, target) })));
  }

  _drawMap() {
    if (!this.visible || !this.nodes.size || !this.map.offsetWidth) return;
    const c = this.map.getContext('2d');
    const { width: W, height: H } = this.map;
    const b = this._bounds();
    const k = Math.min((W - 30) / b.w, (H - 30) / b.h);
    const ox = (W - b.w * k) / 2 - b.x * k;
    const oy = (H - b.h * k) / 2 - b.y * k;
    this._mapT = { k, ox, oy };
    const css = getComputedStyle(this.root);
    c.clearRect(0, 0, W, H);
    for (const [id, n] of this.nodes) {
      const p = this._pos(id);
      c.fillStyle = id === this.app.store.selection ? css.getPropertyValue('--accent') : css.getPropertyValue('--faint');
      c.beginPath();
      c.roundRect(ox + p.x * k, oy + p.y * k, NODE_W * k, n.height * k, 3);
      c.fill();
    }
    c.strokeStyle = css.getPropertyValue('--text');
    c.lineWidth = 2;
    c.strokeRect(ox + (-this.view.x / this.view.z) * k, oy + (-this.view.y / this.view.z) * k, (this.root.clientWidth / this.view.z) * k, (this.root.clientHeight / this.view.z) * k);
  }
}

function capture(el, e) {
  try { el.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
}

