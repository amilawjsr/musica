/**
 * MUSICA | Frame composer
 * scene (GPU or classic) -> cue crossfade -> layers -> safe zones are UI only.
 * The preview, thumbnails and exporter each own an instance; given the same
 * project and audio sample they produce the same picture.
 */

import { GLEngine } from './gl-engine.js';
import { hexToRgb, mixHex, resolvePalette } from './palettes.js';
import { SurrealVisualEngine } from './visualizers.js';
import { drawLayers, readBindings } from './layers.js';
import { classicPreset, isClassic } from './project.js';
import { sceneById } from './scenes.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Decoded images shared by every renderer, keyed by data URL. */
const imageCache = new Map();
export function decodeImage(url) {
  let e = imageCache.get(url);
  if (!e) {
    e = { img: null, promise: null };
    e.promise = fetch(url).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((img) => { e.img = img; }).catch(() => {});
    imageCache.set(url, e);
    if (imageCache.size > 40) imageCache.delete(imageCache.keys().next().value);
  }
  return e;
}
export const preloadImages = (project) => Promise.all(Object.values(project.assets).map((u) => decodeImage(u).promise));

/** The scene cues active at time t: `{ from, to, mix }`. */
export function activeCue(project, t) {
  const base = project; // edits made through `to` must reach the project itself
  const { cues } = project;
  let i = -1;
  while (i + 1 < cues.length && cues[i + 1].t <= t + 1e-4) i++;
  if (i < 0) return { index: -1, to: base, from: null, mix: 1 };
  const next = cues[i + 1]?.t ?? Infinity;
  const fade = Math.min(project.crossfade, Math.max(0.05, (next - cues[i].t) * 0.9));
  const mix = project.crossfade > 0 ? clamp((t - cues[i].t) / fade, 0, 1) : 1;
  return { index: i, to: cues[i], from: mix < 1 ? (i ? cues[i - 1] : base) : null, mix };
}

export class Renderer {
  /** @param {{ blocking?: boolean, gl?: boolean }} opts blocking waits for shaders (export). */
  constructor({ blocking = false, gl = true } = {}) {
    this.blocking = blocking;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.engine = null;
    if (gl) {
      try {
        this.engine = new GLEngine(document.createElement('canvas'));
      } catch (_) { /* classic scenes still work without WebGL2 */ }
    }
    this.classics = new Map();
    this.renderScale = 1;
    this._scratch = null;
    this.reset();
  }

  /** Forget time-dependent state (seek, new export). */
  reset() {
    this.flow = 0;
    this.lastTime = null;
    this.layerState = new Map();
    this.sceneState = {};
    this.sceneSpin = 0;
    this.classics.clear();
    this.engine?.reset();
  }

  setSize(w, h) {
    w = Math.max(2, Math.round(w));
    h = Math.max(2, Math.round(h));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.classics.clear();
    }
  }

  scratch = (w, h) => {
    this._scratch ||= (() => {
      const canvas = document.createElement('canvas');
      return { canvas, ctx: canvas.getContext('2d') };
    })();
    const s = this._scratch;
    if (s.canvas.width !== w || s.canvas.height !== h) {
      s.canvas.width = w;
      s.canvas.height = h;
    }
    return s;
  };

  _drawScene(ctx, project, cue, sample, dt, mods, alpha) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    const { scene } = cue;
    const palette = resolvePalette(cue.palette);
    const post = project.post;
    const zoom = scene.zoom * (1 + (mods.zoom || 0) * 0.35);
    const rotate = (scene.rotate * Math.PI) / 180 + this.sceneSpin;
    const hue = ((post.hue + (mods.hue || 0) * 160) * Math.PI) / 180;
    const fx = {
      bloom: clamp(post.bloom + (mods.glow || 0) * 0.6, 0, 1.6), trail: post.trail, chroma: clamp(post.chroma + (mods.chroma || 0) * 0.9, 0, 1.5),
      vignette: post.vignette, grain: post.grain, exposure: post.exposure * (1 + (mods.flash || 0) * 0.7), contrast: post.contrast, saturation: post.saturation, hue,
    };
    ctx.globalAlpha = alpha;
    if (!isClassic(scene.id) && this.engine) {
      const k = this.renderScale;
      this.engine.setSize(W * k, H * k);
      const ok = this.engine.render({
        sceneId: scene.id, values: scene.values, palette, post: fx, sym: scene.symmetry,
        view: { zoom, rotate, x: scene.x, y: scene.y }, sample, dt, time: sample.time, flow: this.flow + (scene.seed % 50) * 1.7, seed: scene.seed, wait: this.blocking,
      });
      if (ok) ctx.drawImage(this.engine.canvas, 0, 0, W, H);
      else {
        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, W, H);
      }
      this.pending = !ok || this.engine.lastReady !== scene.id;
    } else {
      this._drawClassic(ctx, scene, palette, sample, dt, fx, zoom, rotate, W, H);
      this.pending = false;
    }
    if (scene.dim > 0) {
      ctx.globalAlpha = alpha * scene.dim;
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = 1;
  }

  _drawClassic(ctx, scene, palette, sample, dt, fx, zoom, rotate, W, H) {
    const id = isClassic(scene.id) ? scene.id : 'classic:cosmic-nebula';
    const preset = classicPreset(id);
    // Classic engines fill many soft gradients; 1440 px is visually lossless and keeps 4K exports quick.
    const k = Math.min(1, 1440 / Math.max(W, H));
    const w = Math.round(W * k);
    const h = Math.round(H * k);
    let e = this.classics.get(id);
    if (!e || e.canvas.width !== w || e.canvas.height !== h) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      e = { canvas, ctx: canvas.getContext('2d', { alpha: false }), eng: new SurrealVisualEngine(scene.seed) };
      e.eng.applyPreset(preset);
      e.ctx.fillStyle = palette.bg;
      e.ctx.fillRect(0, 0, w, h);
      if (this.classics.size > 2) this.classics.delete(this.classics.keys().next().value);
      this.classics.set(id, e);
    }
    e.eng.palette = { bg: hexToRgb(palette.bg), colors: palette.colors.map(hexToRgb) };
    const p = preset.params || {};
    e.eng.speed = (p.speed ?? 1) * scene.speed;
    e.eng.density = (p.density ?? 1) * (0.4 + scene.values[0] * 1.2);
    e.eng.glow = (p.glow ?? 1.1) * (0.5 + fx.bloom * 1.2);
    e.eng.trail = fx.trail > 0 ? 0.6 + fx.trail * 0.38 : p.trail ?? 0.78;
    e.eng.mirror = scene.symmetry === 1 || (scene.symmetry === 0 && Boolean(p.mirror));
    e.eng.kaleidoscope = scene.symmetry > 2 ? scene.symmetry : scene.symmetry === 0 ? p.kaleidoscope ?? 0 : 0;
    e.eng.render(e.ctx, w, h, sample, dt);
    ctx.save();
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2 - scene.x * Math.min(W, H) * 0.5, H / 2 + scene.y * Math.min(W, H) * 0.5);
    ctx.rotate(-rotate);
    ctx.scale(zoom, zoom);
    ctx.drawImage(e.canvas, -W / 2, -H / 2, W, H);
    ctx.restore();
  }

  /**
   * Compose one frame.
   * @param {object} project
   * @param {object} sample audio sample (see audio.js)
   * @param {number} dt seconds since the previous frame
   * @param {{ layers?: boolean, meta?: object }} opts
   */
  render(project, sample, dt, { layers = true, meta = null } = {}) {
    const { ctx } = this;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const mods = readBindings(project.bindings, sample, this.sceneState, dt);
    const cue = activeCue(project, sample.idle ? 0 : sample.time);
    this.flow += dt * cue.to.scene.speed * (0.5 + sample.energy * 0.7) * (1 + (mods.warp || 0) * 1.6);
    this.sceneSpin += dt * (mods.spin || 0) * 0.9;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (cue.from) this._drawScene(ctx, project, cue.from, sample, dt, mods, 1);
    const e = cue.mix * cue.mix * (3 - 2 * cue.mix);
    this._drawScene(ctx, project, cue.to, sample, dt, mods, cue.from ? e : 1);
    const pa = resolvePalette(cue.to.palette);
    let palette = pa;
    if (cue.from) {
      const pb = resolvePalette(cue.from.palette);
      palette = { ...pa, bg: mixHex(pb.bg, pa.bg, e), colors: pa.colors.map((c, i) => mixHex(pb.colors[i], c, e)) };
    }
    if (layers) {
      drawLayers(ctx, W, H, project.layers, {
        sample, dt, palette, seed: project.seed, state: this.layerState, scratch: this.scratch,
        meta: { title: project.meta.title || meta?.title || '', artist: project.meta.artist || meta?.artist || '', peaks: meta?.peaks },
        artwork: project.artwork ? decodeImage(project.assets[project.artwork]).img : null,
        images: (id) => (project.assets[id] ? decodeImage(project.assets[id]).img : null),
      });
    }
    return cue;
  }

  dispose() {
    this.engine?.dispose();
    this.engine = null;
    this.classics.clear();
  }
}

export const sceneName = (id) => (isClassic(id) ? classicPreset(id)?.name : sceneById(id)?.name) || 'Scene';
