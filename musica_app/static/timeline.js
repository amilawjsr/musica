/**
 * MUSICA | Timeline
 * Waveform with song sections, scene cues, clip range and scrubbing.
 */

import { h, menu, time } from './ui.js';
import { sceneName } from './renderer.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Timeline {
  constructor(app, root) {
    this.app = app;
    this.canvas = h('canvas.wave', { 'aria-hidden': 'true' });
    this.head = h('i.playhead', { hidden: true });
    this.marks = h('div.cues');
    this.sections = h('div.song-sections');
    this.clipEl = h('div.clip', { hidden: true }, h('i.clip-handle.start', { dataset: { h: 'start' } }), h('i.clip-handle.end', { dataset: { h: 'end' } }), h('output'));
    this.empty = h('div.timeline-empty', null, 'Add a song to see its structure here');
    this.track = h('div.track', {
      role: 'slider', tabIndex: 0, 'aria-label': 'Song position', 'aria-valuemin': '0', 'aria-valuemax': '0', 'aria-valuenow': '0',
    }, this.canvas, this.clipEl, this.head);
    root.append(this.sections, this.track, this.marks, this.empty);
    this._events();
    new ResizeObserver(() => this.draw()).observe(this.track);
    app.store.addEventListener('change', () => this.syncCues());
    for (const t of ['track', 'analysis', 'state']) app.engine.addEventListener(t, () => this.sync());
    this.sync();
  }

  get duration() { return this.app.engine.track ? this.app.engine.duration : 0; }

  sync() {
    const has = this.duration > 0;
    this.empty.hidden = has;
    this.empty.textContent = this.app.engine.isLive ? 'Listening to live input' : 'Add a song to see its structure here';
    this.track.hidden = !has;
    this.track.setAttribute('aria-valuemax', String(Math.round(this.duration)));
    const a = this.app.engine.track?.analysis;
    const key = has ? `${this.app.engine.track.title}${Boolean(a)}${this.duration}` : '';
    if (key !== this._key) {
      this._key = key;
      this.sections.replaceChildren(...(a?.sections || []).map((s) => h('button', {
        type: 'button', title: `${s.label}, ${time(s.start)} to ${time(s.end)}`,
        style: { left: `${(s.start / this.duration) * 100}%`, width: `${((s.end - s.start) / this.duration) * 100}%`, '--level': s.level.toFixed(2) },
        onclick: () => this.app.engine.seek(s.start), ondblclick: () => this.app.setClip(s.start, s.end),
      }, h('span', null, s.label))));
      this.draw();
    }
    this.syncCues();
    this.syncClip();
  }

  syncCues() {
    const d = this.duration;
    if (!d) {
      this.marks.replaceChildren();
      return;
    }
    const cues = this.app.project.cues;
    const key = `${d}|${cues.map((c) => `${c.t.toFixed(2)}${c.scene.id}`).join()}`;
    if (key === this._cueKey) return;
    this._cueKey = key;
    this.marks.replaceChildren(...cues.map((c, i) => {
      const el = h('button.cue', {
        type: 'button', style: { left: `${(c.t / d) * 100}%` }, 'aria-label': `Scene cue at ${time(c.t)}: ${sceneName(c.scene.id)}`, title: `${sceneName(c.scene.id)} at ${time(c.t)}`,
      }, h('span', null, sceneName(c.scene.id)));
      let moved = false;
      let x0 = 0;
      const gk = `cue${i}${Date.now()}`;
      el.addEventListener('pointerdown', (e) => {
        moved = false;
        x0 = e.clientX;
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (!el.hasPointerCapture(e.pointerId) || (!moved && Math.abs(e.clientX - x0) < 4)) return;
        moved = true;
        const prev = cues[i - 1]?.t ?? 0;
        const next = cues[i + 1]?.t ?? d;
        const t = clamp(this.snap(this._time(e)), prev + 0.1, next - 0.1);
        el.style.left = `${(t / d) * 100}%`;
        el.dataset.t = String(t);
      });
      el.addEventListener('pointerup', () => {
        if (moved && el.dataset.t) this.app.store.commit((p) => { p.cues[i].t = Number(el.dataset.t); }, gk);
      });
      el.addEventListener('click', () => {
        if (moved) return;
        this.app.engine.seek(c.t + 0.001);
        menu(el, [
          { icon: 'sliders', label: 'Edit this scene', onclick: () => { this.app.store.select(null); this.app.openInspector(); } },
          { icon: 'scenes', label: 'Change scene', onclick: () => this.app.openPanel('scenes') },
          { icon: 'trash', label: 'Remove cue', danger: true, onclick: () => this.app.store.commit((p) => { p.cues.splice(i, 1); }) },
        ]);
      });
      return el;
    }));
  }

  syncClip() {
    const c = this.app.clip;
    const d = this.duration;
    this.clipEl.hidden = !c || !d;
    if (!c || !d) return;
    this.clipEl.style.left = `${(c.start / d) * 100}%`;
    this.clipEl.style.width = `${((c.end - c.start) / d) * 100}%`;
    this.clipEl.querySelector('output').textContent = `${(c.end - c.start).toFixed(1)} s`;
  }

  /** Nearest beat when one is close. */
  snap(t) {
    const beats = this.app.engine.track?.analysis?.beats;
    if (!beats?.length) return t;
    let lo = 0;
    let hi = beats.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (beats[m] < t) lo = m + 1;
      else hi = m;
    }
    const near = Math.abs(beats[lo] - t) < Math.abs((beats[lo - 1] ?? -9) - t) ? beats[lo] : beats[lo - 1];
    return Math.abs(near - t) < 0.3 ? near : t;
  }

  _time(e) {
    const b = this.track.getBoundingClientRect();
    return clamp((e.clientX - b.left) / b.width, 0, 1) * this.duration;
  }

  _events() {
    let mode = null;
    this.track.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      mode = e.target.dataset?.h || 'seek';
      this.track.setPointerCapture(e.pointerId);
      if (mode === 'seek') this.app.engine.seek(this._time(e));
    });
    this.track.addEventListener('pointermove', (e) => {
      if (!mode || !this.track.hasPointerCapture(e.pointerId)) return;
      const t = this._time(e);
      if (mode === 'seek') this.app.engine.seek(t);
      else {
        const c = this.app.clip;
        const s = e.altKey ? t : this.snap(t);
        if (mode === 'start') this.app.setClip(Math.min(s, c.end - 1), c.end);
        else this.app.setClip(c.start, Math.max(s, c.start + 1));
      }
    });
    const end = () => { mode = null; };
    this.track.addEventListener('pointerup', end);
    this.track.addEventListener('pointercancel', end);
    this.track.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 5, ArrowLeft: -5, PageUp: 15, PageDown: -15 }[e.key];
      if (e.key === 'Home') this.app.engine.seek(0);
      else if (d) this.app.engine.seek(clamp(this.app.engine.currentTime + d, 0, this.duration));
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
  }

  draw() {
    const c = this.canvas;
    const w = this.track.clientWidth;
    const H = this.track.clientHeight;
    if (!w || !H) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = w * dpr;
    c.height = H * dpr;
    this._played = null;
    const peaks = this.app.engine.track?.analysis?.peaks;
    const paint = (color, alpha) => {
      const o = document.createElement('canvas');
      o.width = c.width;
      o.height = c.height;
      const x = o.getContext('2d');
      x.scale(dpr, dpr);
      x.fillStyle = color;
      x.globalAlpha = alpha;
      const n = Math.floor(w / 3);
      for (let i = 0; i < n; i++) {
        let v = 0.06;
        if (peaks) for (let j = Math.floor((i / n) * peaks.length); j <= ((i + 1) / n) * peaks.length && j < peaks.length; j++) v = Math.max(v, peaks[j]);
        const bh = Math.max(2, v * (H - 6));
        x.beginPath();
        x.roundRect(i * 3 + 0.5, (H - bh) / 2, 2, bh, 1);
        x.fill();
      }
      return o;
    };
    const css = getComputedStyle(document.documentElement);
    this.base = paint(css.getPropertyValue('--text').trim(), 0.28);
    this.done = paint(css.getPropertyValue('--accent').trim(), 1);
    this.tick(true);
  }

  tick(force = false) {
    const d = this.duration;
    if (!d || !this.base) return;
    const t = this.app.engine.currentTime;
    const x = Math.round((t / d) * this.canvas.width);
    if (!force && x === this._x) return;
    this._x = x;
    const c = this.canvas.getContext('2d');
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.drawImage(this.base, 0, 0);
    if (x > 0) c.drawImage(this.done, 0, 0, x, this.canvas.height, 0, 0, x, this.canvas.height);
    this.head.hidden = false;
    this.head.style.transform = `translateX(${(t / d) * this.track.clientWidth}px)`;
    const s = Math.round(t);
    if (s !== this._s) {
      this._s = s;
      this.track.setAttribute('aria-valuenow', String(s));
      this.track.setAttribute('aria-valuetext', `${time(t)} of ${time(d)}`);
    }
  }
}
