/**
 * MUSICA | Live thumbnails
 * One shared renderer paints every preview. A thumbnail is drawn when it scrolls
 * into view and animates only while hovered or focused.
 */

import { Renderer } from './renderer.js';
import { createSample, idleSample } from './audio.js';
import { loadFonts } from './layers.js';
import { formatById } from './project.js';

const items = new WeakMap();
const queue = new Set();
let renderer = null;
let running = false;
let live = null;
let paused = false;
const sample = createSample();

const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
  for (const e of entries) {
    const it = items.get(e.target);
    if (!it) continue;
    it.visible = e.isIntersecting;
    if (it.visible && !it.done) enqueue(e.target);
    else if (!it.visible) queue.delete(e.target);
  }
}, { rootMargin: '120px' });

function ensure() {
  renderer ||= new Renderer();
  return renderer;
}

function draw(canvas, it, t, dt, fresh) {
  const r = ensure();
  const project = it.get();
  const f = formatById(project.format);
  const long = 300;
  const k = long / Math.max(f.w, f.h);
  r.setSize(f.w * k, f.h * k);
  if (fresh) r.reset();
  idleSample(t, 0.95, sample);
  r.render(project, sample, dt, { meta: it.meta?.() });
  if (r.pending) return false;
  if (canvas.width !== r.canvas.width || canvas.height !== r.canvas.height) {
    canvas.width = r.canvas.width;
    canvas.height = r.canvas.height;
  }
  canvas.getContext('2d').drawImage(r.canvas, 0, 0);
  return true;
}

function enqueue(canvas) {
  queue.add(canvas);
  if (!running) {
    running = true;
    loadFonts().then(() => requestAnimationFrame(pump));
  }
}

function pump() {
  const start = performance.now();
  let waiting = false;
  if (!paused) {
    for (const canvas of [...queue]) {
      if (performance.now() - start > 9) break;
      const it = items.get(canvas);
      if (!it || !canvas.isConnected) {
        queue.delete(canvas);
        continue;
      }
      // Classic scenes build up trails, so give them a few frames.
      const frames = String(it.get().scene.id).startsWith('classic:') ? 14 : 2;
      let ok = true;
      for (let i = 0; i < frames && ok; i++) ok = draw(canvas, it, 7.8 + i * 0.04, 0.04, i === 0);
      if (ok) {
        it.done = true;
        canvas.classList.add('ready');
        queue.delete(canvas);
      } else {
        // Shader still compiling: rotate to the back and try others.
        queue.delete(canvas);
        queue.add(canvas);
        waiting = true;
        break;
      }
    }
    if (live && live.canvas.isConnected) {
      const now = performance.now() / 1000;
      const it = items.get(live.canvas);
      if (it && now - live.last > 1 / 40) {
        if (draw(live.canvas, it, 7.8 + now - live.t0, Math.min(0.05, now - live.last), live.fresh)) live.canvas.classList.add('ready');
        live.fresh = false;
        live.last = now;
      }
    }
  }
  if (queue.size || live) (waiting ? setTimeout : requestAnimationFrame)(pump, 30);
  else running = false;
}

/** @param {() => object} get returns the project to draw */
export function thumb(get, meta = null) {
  const canvas = document.createElement('canvas');
  canvas.className = 'thumb';
  canvas.width = 9;
  canvas.height = 12;
  canvas.setAttribute('aria-hidden', 'true');
  items.set(canvas, { get, meta, done: false, visible: false });
  if (io) io.observe(canvas);
  else enqueue(canvas);
  return canvas;
}

/** Animate `canvas` while the pointer or focus is on `host`. */
export function liveOn(host, canvas) {
  const on = () => {
    const now = performance.now() / 1000;
    live = { canvas, t0: now, last: now - 0.03, fresh: true };
    if (!running) {
      running = true;
      requestAnimationFrame(pump);
    }
  };
  const off = () => { if (live?.canvas === canvas) live = null; };
  host.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && on());
  host.addEventListener('pointerleave', off);
  host.addEventListener('focus', () => host.matches(':focus-visible') && on());
  host.addEventListener('blur', off);
}

/** Lay a moving preview over `media` while a mouse rests on `host`. */
export function hoverLive(host, media, get) {
  let canvas = null;
  let timer = 0;
  const off = () => {
    clearTimeout(timer);
    if (live?.canvas === canvas) live = null;
    canvas?.remove();
    canvas = null;
  };
  host.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const now = performance.now() / 1000;
      const project = get();
      canvas = document.createElement('canvas');
      canvas.className = 'thumb';
      items.set(canvas, { get: () => project, meta: null, done: true, visible: true });
      media.append(canvas);
      live = { canvas, t0: now, last: now - 0.03, fresh: true };
      if (!running) {
        running = true;
        requestAnimationFrame(pump);
      }
    }, 90);
  });
  host.addEventListener('pointerleave', off);
}

export const pauseThumbs = (v) => { paused = v; };
