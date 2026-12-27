/**
 * MUSICA | Design canvas
 * Artboard with pan and zoom, direct manipulation of layers, snapping and safe zones.
 * Selection UI is DOM over the picture, so it stays sharp and is never exported.
 */

import { h, icon, iconButton, menu } from './ui.js';
import { formatById } from './project.js';
import { layerType } from './layers.js';

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = (d) => (d * Math.PI) / 180;

/** Areas covered by each app's interface, as fractions of the frame. */
export const SAFE_ZONES = {
  tiktok: { name: 'TikTok', top: 0.07, bottom: 0.2, right: 0.14, left: 0.03 },
  reels: { name: 'Reels', top: 0.11, bottom: 0.21, right: 0.12, left: 0.03 },
  shorts: { name: 'Shorts', top: 0.08, bottom: 0.18, right: 0.15, left: 0.03 },
};

export class Stage {
  constructor(app, root) {
    this.app = app;
    this.root = root;
    this.view = { z: 1, x: 0, y: 0, auto: true };
    this.pointers = new Map();
    this.gesture = null;
    this.space = false;
    this.safe = null;

    this.board = h('div.artboard', null, app.renderer.canvas);
    this.guides = h('div.guides');
    this.safeEl = h('div.safe', { hidden: true });
    this.sel = h('div.selection', { hidden: true }, HANDLES.map((d) => h(`i.handle.${d}`, { dataset: { h: d } })), h('i.handle.rot', { dataset: { h: 'rot' } }, icon('rotate')));
    this.hover = h('div.hover-box', { hidden: true });
    this.bar = h('div.float-bar', { hidden: true, role: 'toolbar', 'aria-label': 'Layer actions' });
    this.empty = h('div.drop-hint', { hidden: true }, icon('upload'), h('b', null, 'Drop to load'));
    root.append(this.board, this.safeEl, this.guides, this.hover, this.sel, this.bar, this.empty);
    this._buildBar();
    this._events();
    new ResizeObserver(() => this.layout()).observe(root);
    app.store.addEventListener('change', () => this.refresh());
    app.store.addEventListener('select', () => this.refresh());
  }

  /* ---------------------------------------------------------------- viewport */

  get size() {
    return { w: this.root.clientWidth, h: this.root.clientHeight };
  }

  get filling() {
    return this.app.simple && this.app.step === 'song' && !this.app.presenting;
  }

  fitScale() {
    const f = formatById(this.app.project.format);
    const { w, h: H } = this.size;
    const pad = this.root.classList.contains('pip') ? 0 : w < 600 ? 20 : 56;
    // The first step fills the whole view with the picture.
    if (this.filling) return Math.max(w / f.w, H / f.h);
    return Math.max(4, Math.min((w - pad) / f.w, (H - pad) / f.h));
  }

  /** Artboard rectangle in stage pixels. */
  rect() {
    const f = formatById(this.app.project.format);
    const { w, h: H } = this.size;
    const s = this.fitScale() * this.view.z;
    const bw = f.w * s;
    const bh = f.h * s;
    return { x: (w - bw) / 2 + this.view.x, y: (H - bh) / 2 + this.view.y, w: bw, h: bh };
  }

  fit() {
    this.view = { z: 1, x: 0, y: 0, auto: true };
    this.layout();
  }

  zoomTo(z, cx = this.size.w / 2, cy = this.size.h / 2) {
    z = clamp(z, 0.25, 8);
    const r = this.rect();
    const u = (cx - r.x) / r.w;
    const v = (cy - r.y) / r.h;
    this.view.z = z;
    this.view.auto = false;
    const n = this.rect();
    this.view.x += cx - (n.x + u * n.w);
    this.view.y += cy - (n.y + v * n.h);
    this.layout();
  }

  layout() {
    const r = this.rect();
    if (r.w <= 4) return;
    Object.assign(this.board.style, { width: `${r.w}px`, height: `${r.h}px`, transform: `translate(${r.x}px, ${r.y}px)` });
    this._resizeBacking(r);
    if (this.app.zoomLabel) this.app.zoomLabel.textContent = `${Math.round(this.view.z * 100)}%`;
    if (this.safe) this._drawSafe(r);
    this._place();
    this.app.invalidate();
  }

  _resizeBacking(r) {
    if (this.app.exporting) return;
    const f = formatById(this.app.project.format);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    // Never render more pixels than a 1080p export has; round so small nudges do not reallocate.
    const short = clamp(Math.ceil((Math.min(r.w, r.h) * dpr) / 60) * 60, 180, this.filling ? 720 : 1080);
    const k = short / Math.min(f.w, f.h);
    this.app.renderer.setSize(f.w * k, f.h * k);
  }

  setSafe(id) {
    this.safe = id && SAFE_ZONES[id] ? id : null;
    this.layout();
    this.safeEl.hidden = !this.safe;
  }

  _drawSafe(r) {
    const z = SAFE_ZONES[this.safe];
    Object.assign(this.safeEl.style, { width: `${r.w}px`, height: `${r.h}px`, transform: `translate(${r.x}px, ${r.y}px)` });
    this.safeEl.replaceChildren(
      h('i', { style: { left: 0, right: 0, top: 0, height: `${z.top * 100}%` } }),
      h('i', { style: { left: 0, right: 0, bottom: 0, height: `${z.bottom * 100}%` } }),
      h('i', { style: { right: 0, width: `${z.right * 100}%`, top: `${z.top * 100}%`, bottom: `${z.bottom * 100}%` } }),
      h('b', null, `${z.name} buttons and captions cover the shaded area`),
    );
  }

  /* --------------------------------------------------------------- selection */

  _box(l) {
    const r = this.rect();
    return { cx: r.x + l.x * r.w, cy: r.y + l.y * r.h, w: l.w * r.w, h: l.h * r.h, a: l.rotation };
  }

  refresh() {
    const f = this.app.project.format;
    if (f !== this._format) {
      this._format = f;
      this.fit();
    } else this._place();
  }

  _place() {
    const l = this.app.store.selected;
    const show = Boolean(l) && !l.hidden && !this.root.classList.contains('pip') && !this.app.presenting;
    this.sel.hidden = !show;
    this.bar.hidden = !show || Boolean(this.gesture?.moved);
    if (!show) return;
    const b = this._box(l);
    Object.assign(this.sel.style, { width: `${b.w}px`, height: `${b.h}px`, transform: `translate(${b.cx - b.w / 2}px, ${b.cy - b.h / 2}px) rotate(${b.a}deg)` });
    this.sel.classList.toggle('locked', l.locked);
    this.sel.classList.toggle('tiny', b.w < 70 || b.h < 46);
    const { w, h: H } = this.size;
    const half = Math.abs(b.w * Math.sin(rad(b.a))) / 2 + Math.abs(b.h * Math.cos(rad(b.a))) / 2;
    const bw = this.bar.offsetWidth || 200;
    let y = b.cy - half - 58;
    if (y < 8) y = b.cy + half + 18;
    this.bar.style.transform = `translate(${clamp(b.cx - bw / 2, 8, Math.max(8, w - bw - 8))}px, ${clamp(y, 8, H - 48)}px)`;
    this.lockBtn.replaceChildren(icon(l.locked ? 'lock' : 'unlock'));
    this.lockBtn.setAttribute('aria-pressed', String(l.locked));
  }

  _buildBar() {
    const a = this.app.actions;
    this.lockBtn = iconButton('unlock', 'Lock', () => a.toggleLock());
    this.bar.append(
      iconButton('sliders', 'Edit', () => this.app.openInspector()),
      iconButton('copy', 'Duplicate', () => a.duplicate()),
      iconButton('front', 'Bring forward', () => a.reorder(1)),
      iconButton('back', 'Send backward', () => a.reorder(-1)),
      this.lockBtn,
      iconButton('trash', 'Delete', () => a.remove()),
    );
    this.bar.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  /** Topmost layer under a point; full-frame effects are only hit when nothing else is. */
  hit(px, py) {
    if (this.app.simple && this.app.step !== 'edit') return null;
    const r = this.rect();
    const inside = (l) => {
      const dx = px - (r.x + l.x * r.w);
      const dy = py - (r.y + l.y * r.h);
      const a = -rad(l.rotation);
      const x = dx * Math.cos(a) - dy * Math.sin(a);
      const y = dx * Math.sin(a) + dy * Math.cos(a);
      const pad = 6;
      return Math.abs(x) <= (l.w * r.w) / 2 + pad && Math.abs(y) <= (l.h * r.h) / 2 + pad;
    };
    const list = this.app.project.layers.filter((l) => !l.hidden && !l.locked && inside(l));
    const small = list.filter((l) => l.w < 0.97 || l.h < 0.97);
    // Prefer the smaller of overlapping items: a title on a card, not the card.
    if (small.length) {
      const top = small[small.length - 1];
      const tiny = small.filter((l) => l.w * l.h < top.w * top.h * 0.5).pop();
      return tiny || top;
    }
    return null;
  }

  _point(e) {
    const b = this.root.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }

  _events() {
    const { root, app } = this;
    root.addEventListener('pointerdown', (e) => this._down(e));
    root.addEventListener('pointermove', (e) => this._move(e));
    for (const t of ['pointerup', 'pointercancel']) root.addEventListener(t, (e) => this._up(e));
    root.addEventListener('pointerleave', () => { this.hover.hidden = true; });
    root.addEventListener('wheel', (e) => {
      if (root.classList.contains('pip')) return;
      e.preventDefault();
      const p = this._point(e);
      if (e.ctrlKey || e.metaKey) this.zoomTo(this.view.z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.01)), p.x, p.y);
      else if (!app.simple) {
        this.view.x -= e.shiftKey ? e.deltaY : e.deltaX;
        this.view.y -= e.shiftKey ? 0 : e.deltaY;
        this._limit();
        this.layout();
      }
    }, { passive: false });
    root.addEventListener('dblclick', (e) => {
      const p = this._point(e);
      const l = this.hit(p.x, p.y);
      if (l) {
        app.store.select(l.id);
        app.openInspector(layerType(l.type).text ? 'text' : null);
      } else if (!root.classList.contains('pip')) this.fit();
    });
    root.addEventListener('contextmenu', (e) => {
      if (root.classList.contains('pip')) return;
      e.preventDefault();
      if (e.pointerType === 'touch') return;
      const p = this._point(e);
      const l = this.hit(p.x, p.y);
      if (l) app.store.select(l.id);
      const at = { x: e.clientX, y: e.clientY };
      menu(at, l ? app.actions.layerMenu() : [
        { icon: 'plus', label: 'Add element', onclick: () => app.openPanel('elements') },
        { icon: 'create', label: 'New variation', hint: 'G', onclick: () => app.actions.quickGenerate() },
        { icon: 'fit', label: 'Fit to screen', hint: '0', onclick: () => this.fit() },
      ]);
    });
  }

  _limit() {
    const { w, h: H } = this.size;
    const r = this.rect();
    const mx = (w + r.w) / 2 - 60;
    const my = (H + r.h) / 2 - 60;
    this.view.x = clamp(this.view.x, -mx, mx);
    this.view.y = clamp(this.view.y, -my, my);
    this.view.auto = false;
  }

  _down(e) {
    if (this.root.classList.contains('pip')) {
      this.app.setMode('design');
      return;
    }
    if (e.button === 2) return;
    const p = this._point(e);
    this.pointers.set(e.pointerId, p);
    try { this.root.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
    if (this.pointers.size === 2) {
      this._startPinch();
      return;
    }
    if (this.pointers.size > 2) return;
    const store = this.app.store;
    if (e.button === 1 || this.space) {
      this.gesture = { type: 'pan', p0: p, v0: { ...this.view } };
      this.root.classList.add('panning');
      return;
    }
    const handle = e.target.closest?.('.handle')?.dataset.h;
    const sel = store.selected;
    if (handle && sel && !sel.locked) {
      this.gesture = { type: handle === 'rot' ? 'rotate' : 'resize', h: handle, p0: p, l0: { ...sel }, id: sel.id, key: `g${Date.now()}` };
      return;
    }
    // Keep hold of the selected layer even when another overlaps it.
    let l = this.hit(p.x, p.y);
    if (sel && !sel.locked && !sel.hidden && e.target === this.sel) l = l && l.w * l.h < sel.w * sel.h * 0.5 ? l : sel;
    if (!l) {
      this.gesture = { type: 'maybe-pan', p0: p, v0: { ...this.view } };
      return;
    }
    const fresh = l.id !== store.selection;
    store.select(l.id);
    this.gesture = { type: 'move', p0: p, l0: { ...l }, id: l.id, key: `g${Date.now()}`, alt: e.altKey, fresh };
  }

  _startPinch() {
    this.board.style.translate = '';
    const [a, b] = [...this.pointers.values()];
    const sel = this.app.store.selected;
    const g = this.gesture;
    const onLayer = sel && !sel.locked && g && g.type === 'move' && g.id === sel.id;
    this.gesture = {
      type: onLayer ? 'pinch-layer' : 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), a0: Math.atan2(b.y - a.y, b.x - a.x), c0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      z0: this.view.z, l0: sel ? { ...sel } : null, id: sel?.id, key: `g${Date.now()}`, last: null,
    };
  }

  _move(e) {
    const p = this._point(e);
    if (!this.pointers.has(e.pointerId)) {
      if (e.pointerType === 'mouse' && !this.root.classList.contains('pip')) this._hover(p);
      return;
    }
    this.pointers.set(e.pointerId, p);
    const g = this.gesture;
    if (!g) return;
    const r = this.rect();
    if (g.type === 'pinch' || g.type === 'pinch-layer') {
      if (this.pointers.size < 2) return;
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (g.type === 'pinch') {
        const last = g.last || g.c0;
        this.view.x += c.x - last.x;
        this.view.y += c.y - last.y;
        g.last = c;
        this.zoomTo((g.z0 * d) / g.d0, c.x, c.y);
      } else {
        const k = clamp(d / g.d0, 0.1, 10);
        let rot = g.l0.rotation + ((Math.atan2(b.y - a.y, b.x - a.x) - g.a0) * 180) / Math.PI;
        if (Math.abs(((rot % 90) + 90) % 90) < 4 || Math.abs(((rot % 90) + 90) % 90) > 86) rot = Math.round(rot / 90) * 90;
        this._apply(g, { w: g.l0.w * k, h: g.l0.h * k, rotation: rot, x: g.l0.x + (c.x - g.c0.x) / r.w, y: g.l0.y + (c.y - g.c0.y) / r.h });
      }
      return;
    }
    const dx = p.x - g.p0.x;
    const dy = p.y - g.p0.y;
    if (!g.moved && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 7 : 3)) return;
    if (!g.moved) {
      g.moved = true;
      this.bar.hidden = true;
      this.hover.hidden = true;
      if (g.type === 'move' && g.alt) g.id = this.app.actions.duplicate({ silent: true, behind: true }) || g.id;
    }
    if (g.type === 'maybe-pan' && this.app.simple && this.view.auto) {
      if (this.app.step !== 'look') return;
      g.type = 'flick';
      this.board.classList.remove('settle');
    }
    if (g.type === 'flick') {
      g.dx = dx;
      this.board.style.translate = `${dx * 0.5}px 0`;
      return;
    }
    if (g.type === 'maybe-pan') {
      this.root.classList.add('panning');
      g.type = 'pan';
    }
    if (g.type === 'pan') {
      this.view.x = g.v0.x + dx;
      this.view.y = g.v0.y + dy;
      this._limit();
      this.layout();
      return;
    }
    if (g.type === 'move') {
      let x = g.l0.x + (e.shiftKey && Math.abs(dy) > Math.abs(dx) ? 0 : dx / r.w);
      let y = g.l0.y + (e.shiftKey && Math.abs(dx) >= Math.abs(dy) ? 0 : dy / r.h);
      if (!e.ctrlKey && !e.metaKey) ({ x, y } = this._snap(g, x, y, r));
      this._apply(g, { x, y });
    } else if (g.type === 'rotate') {
      const b = this._box(g.l0);
      let a = (Math.atan2(p.y - b.cy, p.x - b.cx) * 180) / Math.PI + 90;
      const step = e.shiftKey ? 15 : 45;
      const near = Math.round(a / step) * step;
      if (e.shiftKey || Math.abs(a - near) < 3) a = near;
      this._apply(g, { rotation: ((((a + 180) % 360) + 360) % 360) - 180 });
    } else if (g.type === 'resize') this._resize(g, dx, dy, r, e);
  }

  _resize(g, dx, dy, r, e) {
    const l = g.l0;
    const a = rad(l.rotation);
    // Work along the layer's own axes, then keep the opposite edge fixed.
    const lx = dx * Math.cos(a) + dy * Math.sin(a);
    const ly = -dx * Math.sin(a) + dy * Math.cos(a);
    const sx = g.h.includes('e') ? 1 : g.h.includes('w') ? -1 : 0;
    const sy = g.h.includes('s') ? 1 : g.h.includes('n') ? -1 : 0;
    const w0 = l.w * r.w;
    const h0 = l.h * r.h;
    const m = e.altKey ? 2 : 1;
    let w = Math.max(16, w0 + sx * lx * m);
    let hh = Math.max(10, h0 + sy * ly * m);
    if (sx && sy && !e.shiftKey) {
      const k = Math.max(w / w0, hh / h0);
      w = w0 * k;
      hh = h0 * k;
    }
    const ox = e.altKey ? 0 : (sx * (w - w0)) / 2;
    const oy = e.altKey ? 0 : (sy * (hh - h0)) / 2;
    this._apply(g, {
      w: w / r.w, h: hh / r.h,
      x: l.x + (ox * Math.cos(a) - oy * Math.sin(a)) / r.w, y: l.y + (ox * Math.sin(a) + oy * Math.cos(a)) / r.h,
    });
  }

  _snap(g, x, y, r) {
    const l = g.l0;
    const tol = 6;
    const lines = [];
    const m = 0.05;
    const others = this.app.project.layers.filter((o) => o.id !== g.id && !o.hidden && o.w < 0.97);
    const solve = (v, size, full, marks) => {
      let best = null;
      for (const mark of marks) {
        for (const edge of [0, -size / 2, size / 2]) {
          const d = Math.abs((v + edge - mark) * full);
          if (d < tol && (!best || d < best.d)) best = { d, v: mark - edge, mark };
        }
      }
      return best;
    };
    const bx = solve(x, l.w, r.w, [0.5, m, 1 - m, 0, 1, ...others.flatMap((o) => [o.x, o.x - o.w / 2, o.x + o.w / 2])]);
    const by = solve(y, l.h, r.h, [0.5, m * (r.w / r.h), 1 - m * (r.w / r.h), 0, 1, ...others.flatMap((o) => [o.y, o.y - o.h / 2, o.y + o.h / 2])]);
    if (bx) lines.push(h('i.v', { style: { left: `${r.x + bx.mark * r.w}px`, top: `${r.y}px`, height: `${r.h}px` } }));
    if (by) lines.push(h('i.h', { style: { top: `${r.y + by.mark * r.h}px`, left: `${r.x}px`, width: `${r.w}px` } }));
    this.guides.replaceChildren(...lines);
    return { x: bx ? bx.v : x, y: by ? by.v : y };
  }

  _apply(g, patch) {
    g.moved = true;
    const c = { ...patch };
    if (c.w !== undefined) c.w = clamp(c.w, 0.01, 3);
    if (c.h !== undefined) c.h = clamp(c.h, 0.005, 3);
    if (c.x !== undefined) c.x = clamp(c.x, -0.5, 1.5);
    if (c.y !== undefined) c.y = clamp(c.y, -0.5, 1.5);
    this.app.actions.updateLayer(g.id, c, g.key);
  }

  _hover(p) {
    const l = this.hit(p.x, p.y);
    const show = l && l.id !== this.app.store.selection && !this.space;
    this.root.classList.toggle('over-layer', Boolean(l));
    this.hover.hidden = !show;
    if (!show) return;
    const b = this._box(l);
    Object.assign(this.hover.style, { width: `${b.w}px`, height: `${b.h}px`, transform: `translate(${b.cx - b.w / 2}px, ${b.cy - b.h / 2}px) rotate(${b.a}deg)` });
  }

  _up(e) {
    this.pointers.delete(e.pointerId);
    const g = this.gesture;
    if (g?.type === 'flick') {
      this.board.classList.add('settle');
      this.board.style.translate = '';
      if (e.type === 'pointerup' && Math.abs(g.dx) > 44) this.app.actions.stepLook(g.dx < 0 ? 1 : -1);
    }
    if (g && (g.type === 'pinch' || g.type === 'pinch-layer') && this.pointers.size) return;
    if (g?.type === 'maybe-pan') this.app.store.select(null);
    this.gesture = null;
    this.root.classList.remove('panning');
    this.guides.replaceChildren();
    this._place();
  }
}
