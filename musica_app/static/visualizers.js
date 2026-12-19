/**
 * MUSICA v2 Surreal Visualization Engine
 * 12 core generative art engines, 120 curated presets, 12 palettes,
 * mirror/kaleidoscope post-FX, aspect-ratio adaptive composition, and studio overlay.
 */

import { PALETTES, PRESETS } from './presets.js';
export { PALETTES, PRESETS };

function rgba(rgb, a) {
  return `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${Math.max(0, Math.min(1, a))})`;
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

export class SurrealVisualEngine {
  constructor() {
    this.presetId = 'cosmic-nebula';
    this.mode = 'nebula';
    this.paletteId = 'nebula';
    this.variant = 0;
    this.folds = 12;
    this.mirror = false;
    this.kaleidoscope = 0;
    this.density = 1.0;
    this.speed = 1.0;
    this.trail = 0.78;
    this.glow = 1.1;

    this.time = 0;
    this.lastBeatCount = 0;
    this.shockwaves = [];

    // Pre-allocated particle pools
    this._initPools();
  }

  applyPreset(preset) {
    if (!preset) return;
    this.presetId = preset.id;
    this.mode = preset.engine;
    this.paletteId = preset.palette;
    const p = preset.params || {};
    this.variant = p.variant ?? 0;
    this.folds = p.folds ?? 12;
    this.mirror = Boolean(p.mirror);
    this.kaleidoscope = p.kaleidoscope ?? 0;
    if (p.speed !== undefined) this.speed = p.speed;
    if (p.density !== undefined) this.density = p.density;
    if (p.trail !== undefined) this.trail = p.trail;
    if (p.glow !== undefined) this.glow = p.glow;
  }

  _initPools() {
    // 1. Nebula spiral particles (up to 1600)
    this.nebulaParticles = Array.from({ length: 1600 }, (_, i) => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.04 + Math.pow(Math.random(), 0.75) * 0.68,
      arm: i % 4,
      speed: 0.15 + Math.random() * 0.45,
      size: 0.7 + Math.random() * 2.6,
      colorIdx: i % 4,
      twinkle: Math.random() * Math.PI * 2,
      z: 0.3 + Math.random() * 0.7,
    }));

    // 2. Bioluminescent jellyfish
    this.jellies = Array.from({ length: 5 }, (_, i) => ({
      x: 0.2 + (i / 4) * 0.6,
      y: 0.25 + (i % 3) * 0.22,
      vx: (Math.random() - 0.5) * 0.04,
      vy: -0.02 - Math.random() * 0.025,
      scale: i === 2 ? 1.25 : 0.65 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      colorIdx: i % 4,
      tentacles: 9 + (i % 4) * 2,
    }));
    this.spores = Array.from({ length: 260 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2.4,
      vy: -0.015 - Math.random() * 0.04,
      drift: Math.random() * Math.PI * 2,
      colorIdx: i % 4,
    }));

    // 3. Quantum 3D neural nodes
    this.nodes = Array.from({ length: 90 }, (_, i) => {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 0.22 + Math.random() * 0.48;
      return {
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        vx: (Math.random() - 0.5) * 0.08,
        vy: (Math.random() - 0.5) * 0.08,
        vz: (Math.random() - 0.5) * 0.08,
        size: 2 + Math.random() * 3.5,
        colorIdx: i % 4,
        phase: Math.random() * Math.PI * 2,
      };
    });

    // 4. Prism crystal shards
    this.shards = Array.from({ length: 42 }, (_, i) => ({
      angle: (i / 42) * Math.PI * 2 + Math.random() * 0.3,
      dist: 0.14 + Math.random() * 0.45,
      size: 16 + Math.random() * 44,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.4,
      sides: i % 3 === 0 ? 3 : i % 3 === 1 ? 4 : 6,
      colorIdx: i % 4,
      orbitSpeed: (0.1 + Math.random() * 0.35) * (i % 2 === 0 ? 1 : -1),
    }));

    // 5. Solar flare embers & background stars
    this.stars = Array.from({ length: 240 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.5 + Math.random() * 1.6,
      twinkle: Math.random() * Math.PI * 2,
    }));
    this.flares = Array.from({ length: 480 }, (_, i) => ({
      angle: Math.random() * Math.PI * 2,
      dist: 0.18 + Math.random() * 0.5,
      speed: 0.2 + Math.random() * 0.65,
      size: 1.0 + Math.random() * 2.8,
      colorIdx: i % 4,
      arc: (Math.random() - 0.5) * 1.6,
    }));
  }

  getPaletteColors(audio) {
    const pal = PALETTES[this.paletteId] || PALETTES.nebula;
    if (!pal.dynamic) {
      return { bg: pal.bg, colors: pal.colors };
    }
    const baseHue = (this.time * 24 + audio.centroid * 140) % 360;
    return {
      bg: pal.bg,
      colors: [
        hslToRgb(baseHue, 0.92, 0.62),
        hslToRgb(baseHue + 75, 0.92, 0.6),
        hslToRgb(baseHue + 165, 0.92, 0.58),
        hslToRgb(baseHue + 250, 0.95, 0.66),
      ],
    };
  }

  /**
   * Render one frame onto the given 2D canvas context.
   */
  render(ctx, width, height, audio, dt, overlay = null) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.time += safeDt * this.speed * (0.85 + audio.energy * 0.75);

    const { bg, colors } = this.getPaletteColors(audio);

    // Spawn shockwave on beat hit
    if (audio.beatCount !== this.lastBeatCount) {
      this.lastBeatCount = audio.beatCount;
      this.shockwaves.push({
        radius: 0.06,
        alpha: 0.75,
        color: colors[audio.beatCount % colors.length],
        width: 2.5 + audio.bass * 4,
      });
      if (this.shockwaves.length > 8) this.shockwaves.shift();
    }

    // Trail / afterglow background clear
    const fadeAlpha = 1 - Math.min(0.95, Math.max(0.04, this.trail * 0.94));
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(${bg[0]},${bg[1]},${bg[2]},${fadeAlpha})`;
    ctx.fillRect(0, 0, width, height);

    // Subtle ambient radial vignette glow
    const cx = width * 0.5;
    const cy = height * 0.5;
    const minDim = Math.min(width, height);
    const maxDim = Math.max(width, height);

    const bgGrad = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, maxDim * 0.72);
    bgGrad.addColorStop(0, rgba(colors[0], (0.08 + audio.bass * 0.12) * this.glow * fadeAlpha * 2.2));
    bgGrad.addColorStop(0.5, rgba(colors[1], (0.04 + audio.mid * 0.06) * this.glow * fadeAlpha * 2.0));
    bgGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    switch (this.mode) {
      case 'nebula':
        this._renderNebula(ctx, width, height, cx, cy, minDim, audio, colors, safeDt);
        break;
      case 'jellyfish':
        this._renderJellyfish(ctx, width, height, cx, cy, minDim, audio, colors, safeDt);
        break;
      case 'mandala':
        this._renderMandala(ctx, width, height, cx, cy, minDim, audio, colors);
        break;
      case 'ferrofluid':
        this._renderFerrofluid(ctx, width, height, cx, cy, minDim, audio, colors);
        break;
      case 'aurora':
        this._renderAurora(ctx, width, height, cx, cy, minDim, audio, colors, safeDt);
        break;
      case 'quantum':
        this._renderQuantum(ctx, width, height, cx, cy, minDim, audio, colors, safeDt);
        break;
      case 'prism':
        this._renderPrism(ctx, width, height, cx, cy, minDim, audio, colors, safeDt);
        break;
      case 'eclipse':
        this._renderEclipse(ctx, width, height, cx, cy, minDim, audio, colors, safeDt);
        break;
      case 'tunnel':
        this._renderTunnel(ctx, width, height, cx, cy, minDim, audio, colors, safeDt);
        break;
      case 'terrain':
        this._renderTerrain(ctx, width, height, cx, cy, minDim, audio, colors);
        break;
      case 'attractor':
        this._renderAttractor(ctx, width, height, cx, cy, minDim, audio, colors);
        break;
      case 'plasma':
        this._renderPlasma(ctx, width, height, cx, cy, minDim, audio, colors);
        break;
      default:
        this._renderNebula(ctx, width, height, cx, cy, minDim, audio, colors, safeDt);
    }
    ctx.restore();

    // Optional Mirror / Kaleidoscope Symmetry Post-FX
    if (this.mirror) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42;
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(ctx.canvas, 0, 0);
      ctx.restore();
    } else if (this.kaleidoscope >= 4) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.28;
      ctx.translate(cx, cy);
      ctx.rotate((Math.PI * 2) / this.kaleidoscope);
      ctx.translate(-cx, -cy);
      ctx.drawImage(ctx.canvas, 0, 0);
      ctx.restore();
    }

    // Update & render beat shockwaves (subtle universal pulse)
    this._renderShockwaves(ctx, cx, cy, minDim, safeDt);

    // Optional song title / artist / progress overlay
    if (overlay && overlay.position && overlay.position !== 'none') {
      this._renderOverlay(ctx, width, height, minDim, overlay, colors, audio);
    }
  }

  _renderShockwaves(ctx, cx, cy, minDim, dt) {
    if (this.shockwaves.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += dt * 0.72;
      sw.alpha *= Math.pow(0.18, dt);
      if (sw.alpha < 0.015 || sw.radius > 1.2) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, sw.radius * minDim, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(sw.color, sw.alpha * 0.55 * this.glow);
      ctx.lineWidth = sw.width * (1 - sw.radius * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* =========================================================================
     1. COSMIC NEBULA VORTEX
     ========================================================================= */
  _renderNebula(ctx, w, h, cx, cy, minDim, audio, colors, dt) {
    ctx.globalCompositeOperation = 'lighter';
    const count = Math.min(this.nebulaParticles.length, Math.floor(820 * this.density));
    const swirl = this.time * 0.45;
    const pulse = 1 + audio.bass * 0.28 + audio.beat * 0.16;

    // Volumetric nebula cloud puffs
    for (let c = 0; c < 4; c++) {
      const a = swirl * (0.4 + c * 0.15) + (c * Math.PI) / 2;
      const dist = minDim * (0.14 + 0.06 * Math.sin(this.time * 0.7 + c));
      const nx = cx + Math.cos(a) * dist;
      const ny = cy + Math.sin(a) * dist;
      const rad = minDim * (0.28 + audio.mid * 0.18);
      const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, rad);
      grad.addColorStop(0, rgba(colors[c], (0.14 + audio.energy * 0.1) * this.glow));
      grad.addColorStop(0.5, rgba(colors[(c + 1) % 4], 0.04 * this.glow));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(nx, ny, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spiral stardust particles
    const freq = audio.freq;
    const fLen = freq.length;
    for (let i = 0; i < count; i++) {
      const p = this.nebulaParticles[i];
      p.angle += dt * p.speed * this.speed * (0.65 + audio.energy * 1.45) / (0.35 + p.radius);
      const fIdx = (i * 3) % Math.min(240, fLen);
      const fVal = freq[fIdx] / 255;

      const spiralOffset = p.radius * 5.2 + p.arm * (Math.PI / 2);
      const a = p.angle + spiralOffset;
      const r = p.radius * minDim * 0.78 * pulse * (1 + fVal * 0.22);

      // Slight elliptical tilt for cosmic 3D feel
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r * (0.78 + 0.18 * Math.sin(this.time * 0.35));

      const twinkle = 0.55 + 0.45 * Math.sin(this.time * 3.5 + p.twinkle);
      const size = p.size * (0.75 + fVal * 1.9 + audio.beat * 0.6) * (minDim / 900);
      const col = colors[p.colorIdx];

      ctx.fillStyle = rgba(col, (0.35 + fVal * 0.65) * twinkle * Math.min(1.3, this.glow));
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.7, size), 0, Math.PI * 2);
      ctx.fill();
    }

    // Harmonic frequency orbit ring around core
    const ringR = minDim * (0.14 + audio.bass * 0.06);
    const segs = 128;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * Math.PI * 2;
      const fVal = freq[Math.floor((i % segs) * 1.6) % fLen] / 255;
      const rr = ringR + fVal * minDim * 0.11 + Math.sin(t * 6 + this.time * 2) * 4;
      const x = cx + Math.cos(t + swirl * 0.4) * rr;
      const y = cy + Math.sin(t + swirl * 0.4) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = rgba(colors[1], 0.72 * this.glow);
    ctx.lineWidth = 2.2 * (minDim / 900);
    ctx.stroke();

    // Glowing singularity core
    const coreR = minDim * (0.09 + audio.subBass * 0.07 + audio.beat * 0.04);
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 2.2);
    coreGrad.addColorStop(0, `rgba(255,255,255,${0.85 * Math.min(1.2, this.glow)})`);
    coreGrad.addColorStop(0.25, rgba(colors[2], 0.65 * this.glow));
    coreGrad.addColorStop(0.6, rgba(colors[0], 0.25 * this.glow));
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  /* =========================================================================
     2. BIOLUMINESCENT ABYSS (JELLYFISH & TENDRILS)
     ========================================================================= */
  _renderJellyfish(ctx, w, h, cx, cy, minDim, audio, colors, dt) {
    ctx.globalCompositeOperation = 'lighter';

    // Drifting deep-sea bioluminescent spores
    const sporeCount = Math.min(this.spores.length, Math.floor(150 * this.density));
    for (let i = 0; i < sporeCount; i++) {
      const s = this.spores[i];
      s.y += s.vy * dt * this.speed * (0.7 + audio.energy * 1.4);
      s.x += Math.sin(this.time * 1.2 + s.drift) * dt * 0.025;
      if (s.y < -0.05) {
        s.y = 1.05;
        s.x = Math.random();
      }
      const px = s.x * w;
      const py = s.y * h;
      const glowR = s.r * (1 + audio.high * 1.6) * (minDim / 800);
      ctx.fillStyle = rgba(colors[s.colorIdx], 0.45 + audio.high * 0.4);
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.8, glowR), 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating medusa / jellyfish
    const jellyCount = Math.max(2, Math.min(this.jellies.length, Math.round(3 + this.density * 2)));
    for (let j = 0; j < jellyCount; j++) {
      const jf = this.jellies[j];
      const pulsePhase = this.time * 2.1 + jf.phase;
      const propel = Math.max(0, Math.sin(pulsePhase));

      jf.x += (jf.vx + Math.sin(this.time * 0.6 + jf.phase) * 0.025) * dt * this.speed;
      jf.y += (jf.vy - propel * 0.045 - audio.bass * 0.04) * dt * this.speed;

      if (jf.y < -0.22) {
        jf.y = 1.22;
        jf.x = 0.15 + Math.random() * 0.7;
      }
      if (jf.x < 0.08) jf.x = 0.08;
      if (jf.x > 0.92) jf.x = 0.92;

      const jx = jf.x * w;
      const jy = jf.y * h;
      const bellW = minDim * 0.11 * jf.scale * (0.9 + propel * 0.18 + audio.bass * 0.25);
      const bellH = minDim * 0.085 * jf.scale * (1.05 - propel * 0.16 + audio.beat * 0.15);
      const colMain = colors[jf.colorIdx];
      const colAlt = colors[(jf.colorIdx + 1) % 4];

      // Ambient halo
      const halo = ctx.createRadialGradient(jx, jy, 0, jx, jy, bellW * 2.3);
      halo.addColorStop(0, rgba(colMain, (0.28 + audio.bass * 0.22) * this.glow));
      halo.addColorStop(0.5, rgba(colAlt, 0.09 * this.glow));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(jx, jy, bellW * 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Flowing silk tentacles
      const tLen = minDim * (0.28 + audio.mid * 0.14) * jf.scale;
      for (let t = 0; t < jf.tentacles; t++) {
        const frac = (t / (jf.tentacles - 1)) * 2 - 1; // -1..1
        const startX = jx + frac * bellW * 0.72;
        const startY = jy + bellH * 0.15;
        const fVal = audio.freq[(j * 16 + t * 5) % audio.freq.length] / 255;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        const segs = 16;
        for (let s = 1; s <= segs; s++) {
          const p = s / segs;
          const wave =
            Math.sin(this.time * 3.2 - p * 5.2 + t * 0.9 + jf.phase) *
            bellW *
            (0.28 + fVal * 0.45) *
            p;
          const tx = startX + frac * p * bellW * 0.22 + wave;
          const ty = startY + p * tLen * (0.85 + Math.cos(t) * 0.2);
          ctx.lineTo(tx, ty);
        }
        ctx.strokeStyle = rgba(t % 2 === 0 ? colMain : colAlt, (0.35 + fVal * 0.45) * this.glow);
        ctx.lineWidth = (1.1 + fVal * 1.8) * (minDim / 900);
        ctx.stroke();
      }

      // Translucent jellyfish bell dome
      ctx.beginPath();
      ctx.moveTo(jx - bellW, jy + bellH * 0.15);
      ctx.bezierCurveTo(
        jx - bellW * 1.05,
        jy - bellH * 1.25,
        jx + bellW * 1.05,
        jy - bellH * 1.25,
        jx + bellW,
        jy + bellH * 0.15
      );
      // Scalloped bottom rim
      const scallops = 6;
      for (let s = scallops; s >= 0; s--) {
        const sx = jx - bellW + (s / scallops) * bellW * 2;
        const sy = jy + bellH * 0.15 + Math.sin(s * Math.PI + this.time * 4) * bellH * 0.14;
        ctx.lineTo(sx, sy);
      }
      ctx.closePath();

      const bellGrad = ctx.createRadialGradient(jx, jy - bellH * 0.4, 0, jx, jy, bellW * 1.1);
      bellGrad.addColorStop(0, `rgba(255,255,255,${0.55 + audio.beat * 0.3})`);
      bellGrad.addColorStop(0.4, rgba(colMain, 0.45 * this.glow));
      bellGrad.addColorStop(1, rgba(colAlt, 0.12));
      ctx.fillStyle = bellGrad;
      ctx.fill();
      ctx.strokeStyle = rgba(colMain, 0.85 * this.glow);
      ctx.lineWidth = 2 * (minDim / 900);
      ctx.stroke();
    }
  }

  /* =========================================================================
     3. SACRED HYPER-MANDALA
     ========================================================================= */
  _renderMandala(ctx, w, h, cx, cy, minDim, audio, colors) {
    ctx.globalCompositeOperation = 'lighter';
    const folds = this.folds || 12;
    const freq = audio.freq;
    const fLen = freq.length;
    const scale = minDim * 0.42;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer celestial rotating rings
    for (let ring = 0; ring < 3; ring++) {
      const r = scale * (0.45 + ring * 0.28) * (1 + audio.bass * 0.12);
      const rot = this.time * (ring % 2 === 0 ? 0.25 : -0.32);
      ctx.save();
      ctx.rotate(rot);
      ctx.strokeStyle = rgba(colors[ring % 4], 0.32 * this.glow);
      ctx.lineWidth = 1.4 * (minDim / 900);
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 12-fold mirrored fractal petals
    for (let layer = 0; layer < 3; layer++) {
      const layerRot = this.time * (layer === 1 ? -0.38 : 0.24 * (layer + 1));
      const baseR = scale * (0.28 + layer * 0.26);
      const col = colors[layer % 4];
      const col2 = colors[(layer + 1) % 4];

      ctx.save();
      ctx.rotate(layerRot);

      for (let f = 0; f < folds; f++) {
        ctx.save();
        ctx.rotate((f / folds) * Math.PI * 2);

        const bin = (layer * 20 + f * 4) % Math.min(200, fLen);
        const amp = (freq[bin] / 255) * (0.65 + audio.energy * 0.8);
        const petalLen = baseR * (0.72 + amp * 0.72 + audio.beat * 0.14);
        const petalW = baseR * (0.18 + audio.mid * 0.16);

        ctx.beginPath();
        ctx.moveTo(baseR * 0.15, 0);
        ctx.bezierCurveTo(
          petalLen * 0.45,
          -petalW,
          petalLen * 0.85,
          -petalW * 0.65,
          petalLen,
          0
        );
        ctx.bezierCurveTo(
          petalLen * 0.85,
          petalW * 0.65,
          petalLen * 0.45,
          petalW,
          baseR * 0.15,
          0
        );

        const grad = ctx.createLinearGradient(0, 0, petalLen, 0);
        grad.addColorStop(0, rgba(col, 0.08));
        grad.addColorStop(0.6, rgba(col, (0.22 + amp * 0.3) * this.glow));
        grad.addColorStop(1, rgba(col2, (0.55 + amp * 0.35) * this.glow));

        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = rgba(col2, (0.45 + amp * 0.5) * this.glow);
        ctx.lineWidth = (1.3 + amp * 1.5) * (minDim / 900);
        ctx.stroke();

        // Orbiting light pearl at petal tip
        if (this.density >= 0.5) {
          ctx.fillStyle = `rgba(255,255,255,${0.6 + amp * 0.4})`;
          ctx.beginPath();
          ctx.arc(petalLen + 6, 0, Math.max(1.5, (2 + amp * 4) * (minDim / 900)), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
      ctx.restore();
    }

    // Center sacred lotus jewel
    const coreR = minDim * (0.065 + audio.subBass * 0.045 + audio.beat * 0.03);
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, coreR * 1.9);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.35, rgba(colors[3], 0.85 * this.glow));
    coreGrad.addColorStop(0.75, rgba(colors[0], 0.35 * this.glow));
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /* =========================================================================
     4. LIQUID FERROFLUID (MAGNETIC CHROME & IRIDESCENT OIL)
     ========================================================================= */
  _renderFerrofluid(ctx, w, h, cx, cy, minDim, audio, colors) {
    const freq = audio.freq;
    const fLen = freq.length;
    const baseR = minDim * (0.2 + audio.subBass * 0.065);
    const points = 160;

    // 3 concentric iridescent magnetic shells
    for (let layer = 2; layer >= 0; layer--) {
      const col = colors[layer % 4];
      const nextCol = colors[(layer + 1) % 4];
      const layerScale = 1 + layer * 0.14;
      const rot = this.time * (0.35 + layer * 0.15) * (layer % 2 === 0 ? 1 : -1);

      ctx.save();
      ctx.globalCompositeOperation = layer === 0 ? 'source-over' : 'lighter';
      ctx.beginPath();

      for (let i = 0; i <= points; i++) {
        const theta = (i / points) * Math.PI * 2;
        // Mirror FFT around circle for symmetry
        const normIdx = Math.abs(((i / points) * 2) - 1);
        const fIdx = Math.floor(normIdx * 95) % fLen;
        const fVal = freq[fIdx] / 255;

        // Sharp ferrofluid magnetic spikes
        const spikeWave =
          Math.pow(Math.max(0, Math.sin(theta * 14 + rot * 2.5)), 3) * (0.14 + audio.bass * 0.35) +
          Math.sin(theta * 7 - rot * 1.8) * (0.06 + audio.mid * 0.16) +
          fVal * (0.34 + audio.beat * 0.25);

        const r = baseR * layerScale * (0.86 + spikeWave);
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      if (layer === 0) {
        // Liquid chrome obsidian interior with specular sheen
        const sheen = ctx.createRadialGradient(
          cx - baseR * 0.35,
          cy - baseR * 0.35,
          baseR * 0.05,
          cx,
          cy,
          baseR * 1.35
        );
        sheen.addColorStop(0, `rgba(255,255,255,${0.65 + audio.high * 0.25})`);
        sheen.addColorStop(0.22, rgba(colors[1], 0.55));
        sheen.addColorStop(0.55, 'rgba(12,12,22,0.96)');
        sheen.addColorStop(0.85, rgba(colors[0], 0.45));
        sheen.addColorStop(1, rgba(colors[2], 0.85));
        ctx.fillStyle = sheen;
        ctx.fill();
        ctx.strokeStyle = rgba(colors[3], 0.9 * this.glow);
        ctx.lineWidth = 2.6 * (minDim / 900);
        ctx.stroke();
      } else {
        ctx.strokeStyle = rgba(col, (0.48 - layer * 0.1 + audio.energy * 0.25) * this.glow);
        ctx.lineWidth = (2.8 - layer * 0.5) * (minDim / 900);
        ctx.stroke();

        const rimGrad = ctx.createRadialGradient(cx, cy, baseR * 0.8, cx, cy, baseR * 1.6);
        rimGrad.addColorStop(0, 'rgba(0,0,0,0)');
        rimGrad.addColorStop(0.65, rgba(nextCol, 0.09 * this.glow));
        rimGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rimGrad;
        ctx.fill();
      }
      ctx.restore();
    }

    // Orbiting liquid mercury droplets
    ctx.globalCompositeOperation = 'lighter';
    const dropCount = Math.floor(28 * this.density);
    for (let d = 0; d < dropCount; d++) {
      const a = this.time * (0.4 + (d % 5) * 0.12) + (d / dropCount) * Math.PI * 2;
      const fVal = freq[(d * 6) % fLen] / 255;
      const dist = baseR * (1.42 + (d % 4) * 0.18 + fVal * 0.45);
      const dx = cx + Math.cos(a) * dist;
      const dy = cy + Math.sin(a) * dist;
      const dr = (3 + fVal * 7) * (minDim / 900);

      const dGrad = ctx.createRadialGradient(dx - dr * 0.3, dy - dr * 0.3, 0, dx, dy, dr * 1.4);
      dGrad.addColorStop(0, '#ffffff');
      dGrad.addColorStop(0.5, rgba(colors[d % 4], 0.85 * this.glow));
      dGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.arc(dx, dy, dr * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle waveform horizon across center
    ctx.beginPath();
    const tData = audio.time;
    const tLen = tData.length;
    for (let i = 0; i < tLen; i += 2) {
      const x = (i / (tLen - 1)) * w;
      const v = (tData[i] - 128) / 128;
      const y = h * 0.84 + v * minDim * (0.08 + audio.energy * 0.08);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba(colors[1], 0.45 * this.glow);
    ctx.lineWidth = 2 * (minDim / 900);
    ctx.stroke();
  }

  /* =========================================================================
     5. ETHEREAL AURORA RIBBONS
     ========================================================================= */
  _renderAurora(ctx, w, h, cx, cy, minDim, audio, colors, dt) {
    ctx.globalCompositeOperation = 'lighter';
    const horizonY = h * 0.68;

    // Deep sky stars
    const starCount = Math.min(this.stars.length, Math.floor(140 * this.density));
    for (let i = 0; i < starCount; i++) {
      const s = this.stars[i];
      if (s.y > 0.66) continue;
      const tw = 0.35 + 0.65 * Math.sin(this.time * 2.5 + s.twinkle);
      ctx.fillStyle = `rgba(255,255,255,${tw * (0.55 + audio.high * 0.45)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r * (minDim / 950), 0, Math.PI * 2);
      ctx.fill();
    }

    // Flowing multi-layered aurora curtains
    const layers = 5;
    const steps = 90;
    const freq = audio.freq;
    const fLen = freq.length;

    for (let l = 0; l < layers; l++) {
      const col = colors[l % 4];
      const baseY = h * (0.24 + l * 0.08);
      const ampScale = h * (0.08 + audio.energy * 0.1);
      const curtainH = h * (0.18 + audio.mid * 0.14 + (l % 2) * 0.06);

      // Draw luminous vertical silk strokes along ribbon curve
      ctx.beginPath();
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const x = frac * w;
        const fVal = freq[Math.floor(frac * 120) % fLen] / 255;
        const wave =
          Math.sin(frac * 5.5 + this.time * (0.9 + l * 0.18) + l * 1.4) * ampScale +
          Math.cos(frac * 11 - this.time * 1.4 + l) * ampScale * 0.35 -
          fVal * h * 0.11;
        const y = baseY + wave;
        pts.push({ x, y, fVal });
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      // Close curtain downward for gradient fill
      ctx.lineTo(w, baseY + curtainH);
      ctx.lineTo(0, baseY + curtainH);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - ampScale, 0, baseY + curtainH);
      grad.addColorStop(0, rgba(col, (0.34 + audio.bass * 0.22) * this.glow));
      grad.addColorStop(0.45, rgba(colors[(l + 1) % 4], 0.14 * this.glow));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Bright glowing ribbon crest
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.strokeStyle = rgba(col, (0.65 + audio.high * 0.3) * this.glow);
      ctx.lineWidth = (2.2 + audio.bass * 2) * (minDim / 900);
      ctx.stroke();
    }

    // Mirror water reflection below horizon
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    waterGrad.addColorStop(0, rgba(colors[0], (0.24 + audio.bass * 0.2) * this.glow));
    waterGrad.addColorStop(0.5, rgba(colors[1], 0.1 * this.glow));
    waterGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Rippling water light streaks
    for (let r = 0; r < 24; r++) {
      const p = r / 24;
      const ry = horizonY + p * p * (h - horizonY);
      const rw = w * (0.2 + 0.55 * Math.sin(this.time * 1.4 + r * 1.1) ** 2) * (0.5 + audio.energy * 0.6);
      const rx = cx + Math.sin(this.time * 0.9 + r * 1.7) * w * 0.16;
      ctx.strokeStyle = rgba(colors[r % 4], (0.28 * (1 - p) + audio.mid * 0.2) * this.glow);
      ctx.lineWidth = (1.5 + p * 2.5) * (minDim / 900);
      ctx.beginPath();
      ctx.moveTo(rx - rw * 0.5, ry);
      ctx.lineTo(rx + rw * 0.5, ry);
      ctx.stroke();
    }
  }

  /* =========================================================================
     6. QUANTUM NEURAL WEB (3D SYNAPTIC CONSTELLATION)
     ========================================================================= */
  _renderQuantum(ctx, w, h, cx, cy, minDim, audio, colors, dt) {
    ctx.globalCompositeOperation = 'lighter';
    const nodeCount = Math.min(this.nodes.length, Math.floor(55 * this.density + 18));
    const rotY = this.time * 0.36;
    const rotX = Math.sin(this.time * 0.22) * 0.45;
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const expand = 1 + audio.bass * 0.24 + audio.beat * 0.18;

    const projected = [];
    for (let i = 0; i < nodeCount; i++) {
      const n = this.nodes[i];
      // Gentle orbital drift
      n.x += Math.sin(this.time * 0.9 + n.phase) * dt * 0.04 * this.speed;
      n.y += Math.cos(this.time * 0.8 + n.phase) * dt * 0.04 * this.speed;

      // 3D rotation
      let x1 = n.x * cosY - n.z * sinY;
      let z1 = n.x * sinY + n.z * cosY;
      let y2 = n.y * cosX - z1 * sinX;
      let z2 = n.y * sinX + z1 * cosX;

      const fov = 1.6;
      const depth = fov / (fov + z2 + 0.85);
      const px = cx + x1 * minDim * 0.88 * expand * depth;
      const py = cy + y2 * minDim * 0.88 * expand * depth;

      const fVal = audio.freq[(i * 4) % audio.freq.length] / 255;
      projected.push({
        x: px,
        y: py,
        depth,
        size: n.size * depth * (0.9 + fVal * 1.8 + audio.beat * 0.6) * (minDim / 850),
        color: colors[n.colorIdx],
        fVal,
      });
    }

    // Synaptic connections
    const maxDist = minDim * (0.21 + audio.mid * 0.06);
    const maxDistSq = maxDist * maxDist;
    for (let i = 0; i < projected.length; i++) {
      const a = projected[i];
      for (let j = i + 1; j < projected.length; j++) {
        const b = projected[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < maxDistSq) {
          const strength = 1 - Math.sqrt(dSq) / maxDist;
          const alpha = strength * strength * (0.42 + audio.energy * 0.45) * this.glow;
          ctx.strokeStyle = rgba(a.color, alpha);
          ctx.lineWidth = (0.8 + strength * 2.0 + audio.beat * 1.2) * (minDim / 900);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // Glowing nodes
    for (let i = 0; i < projected.length; i++) {
      const p = projected[i];
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3.5);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, rgba(p.color, 0.85 * this.glow));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* =========================================================================
     7. PRISM CRYSTAL SHATTER
     ========================================================================= */
  _renderPrism(ctx, w, h, cx, cy, minDim, audio, colors, dt) {
    ctx.globalCompositeOperation = 'lighter';

    // Volumetric caustic light shafts
    const beams = 8;
    for (let b = 0; b < beams; b++) {
      const angle = (b / beams) * Math.PI * 2 + this.time * 0.18;
      const fVal = audio.freq[(b * 18) % audio.freq.length] / 255;
      const beamLen = Math.max(w, h) * (0.55 + fVal * 0.35);
      const spread = 0.05 + fVal * 0.06;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle - spread) * beamLen, cy + Math.sin(angle - spread) * beamLen);
      ctx.lineTo(cx + Math.cos(angle + spread) * beamLen, cy + Math.sin(angle + spread) * beamLen);
      ctx.closePath();

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, beamLen);
      grad.addColorStop(0, rgba(colors[b % 4], (0.22 + audio.beat * 0.2) * this.glow));
      grad.addColorStop(0.6, rgba(colors[(b + 1) % 4], 0.05 * this.glow));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Floating crystal shards
    const shardCount = Math.min(this.shards.length, Math.floor(24 * this.density + 8));
    for (let i = 0; i < shardCount; i++) {
      const s = this.shards[i];
      s.angle += s.orbitSpeed * dt * this.speed * (0.7 + audio.energy * 1.1);
      s.rot += s.rotSpeed * dt * this.speed * (0.8 + audio.mid * 1.4);

      const fVal = audio.freq[(i * 7) % audio.freq.length] / 255;
      const dist = s.dist * minDim * (0.9 + audio.bass * 0.32 + fVal * 0.22);
      const sx = cx + Math.cos(s.angle) * dist;
      const sy = cy + Math.sin(s.angle) * dist;
      const sz = s.size * (0.75 + fVal * 0.9 + audio.beat * 0.25) * (minDim / 900);

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(s.rot);

      ctx.beginPath();
      for (let v = 0; v < s.sides; v++) {
        const va = (v / s.sides) * Math.PI * 2;
        const vr = v % 2 === 0 ? sz : sz * 0.68;
        const vx = Math.cos(va) * vr;
        const vy = Math.sin(va) * vr;
        if (v === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();

      const col = colors[s.colorIdx];
      const col2 = colors[(s.colorIdx + 1) % 4];
      const fillGrad = ctx.createLinearGradient(-sz, -sz, sz, sz);
      fillGrad.addColorStop(0, rgba(col, (0.28 + fVal * 0.3) * this.glow));
      fillGrad.addColorStop(1, rgba(col2, 0.08 * this.glow));
      ctx.fillStyle = fillGrad;
      ctx.fill();

      ctx.strokeStyle = rgba(col, (0.72 + audio.high * 0.28) * this.glow);
      ctx.lineWidth = 1.8 * (minDim / 900);
      ctx.stroke();

      // Inner crystal facet line
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(sz, 0);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
    }

    // Central floating diamond monolith
    const monoR = minDim * (0.12 + audio.subBass * 0.05 + audio.beat * 0.03);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(this.time * 0.7) * 0.25);
    ctx.beginPath();
    ctx.moveTo(0, -monoR * 1.45);
    ctx.lineTo(monoR * 0.85, 0);
    ctx.lineTo(0, monoR * 1.45);
    ctx.lineTo(-monoR * 0.85, 0);
    ctx.closePath();

    const mGrad = ctx.createLinearGradient(-monoR, -monoR, monoR, monoR);
    mGrad.addColorStop(0, `rgba(255,255,255,${0.75 * Math.min(1.2, this.glow)})`);
    mGrad.addColorStop(0.5, rgba(colors[0], 0.55 * this.glow));
    mGrad.addColorStop(1, rgba(colors[2], 0.65 * this.glow));
    ctx.fillStyle = mGrad;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4 * (minDim / 900);
    ctx.stroke();
    ctx.restore();
  }

  /* =========================================================================
     8. SOLAR ECLIPSE CORONA
     ========================================================================= */
  _renderEclipse(ctx, w, h, cx, cy, minDim, audio, colors, dt) {
    const sunR = minDim * (0.175 + audio.subBass * 0.035);
    const freq = audio.freq;
    const fLen = freq.length;

    ctx.globalCompositeOperation = 'lighter';

    // Outer blazing coronal rays
    const rayCount = 96;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + this.time * 0.14;
      const fVal = freq[(i * 3) % fLen] / 255;
      const len = sunR * (1.18 + fVal * 1.15 + audio.beat * 0.35);
      const col = colors[i % 4];

      const grad = ctx.createLinearGradient(
        cx + Math.cos(a) * sunR * 0.95,
        cy + Math.sin(a) * sunR * 0.95,
        cx + Math.cos(a) * len,
        cy + Math.sin(a) * len
      );
      grad.addColorStop(0, rgba(col, (0.65 + fVal * 0.35) * this.glow));
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = (2.2 + fVal * 4.5) * (minDim / 900);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * sunR * 0.96, cy + Math.sin(a) * sunR * 0.96);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }

    // Erupting solar flare particles
    const flareCount = Math.min(this.flares.length, Math.floor(280 * this.density));
    for (let i = 0; i < flareCount; i++) {
      const f = this.flares[i];
      f.dist += dt * f.speed * 0.24 * this.speed * (0.7 + audio.energy * 1.6);
      f.angle += dt * f.arc * 0.35;
      if (f.dist > 0.72) {
        f.dist = 0.18 + Math.random() * 0.04;
        f.angle = Math.random() * Math.PI * 2;
      }
      const r = f.dist * minDim;
      const px = cx + Math.cos(f.angle) * r;
      const py = cy + Math.sin(f.angle) * r;
      const life = 1 - (f.dist - 0.18) / 0.54;
      ctx.fillStyle = rgba(colors[f.colorIdx], life * (0.65 + audio.high * 0.35) * this.glow);
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.8, f.size * life * (minDim / 850)), 0, Math.PI * 2);
      ctx.fill();
    }

    // Intense inner corona halo
    const coronaGrad = ctx.createRadialGradient(cx, cy, sunR * 0.88, cx, cy, sunR * 2.15);
    coronaGrad.addColorStop(0, `rgba(255,255,255,${0.95 * Math.min(1.2, this.glow)})`);
    coronaGrad.addColorStop(0.22, rgba(colors[2], 0.72 * this.glow));
    coronaGrad.addColorStop(0.55, rgba(colors[0], 0.28 * this.glow));
    coronaGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coronaGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, sunR * 2.15, 0, Math.PI * 2);
    ctx.fill();

    // Pitch-black eclipse moon disc
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#030208';
    ctx.beginPath();
    ctx.arc(cx, cy, sunR * 0.96, 0, Math.PI * 2);
    ctx.fill();

    // Thin incandescent diamond-ring rim
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255,255,255,${0.82 + audio.beat * 0.18})`;
    ctx.lineWidth = 2.5 * (minDim / 900);
    ctx.beginPath();
    ctx.arc(cx, cy, sunR * 0.97, 0, Math.PI * 2);
    ctx.stroke();
  }

  /* =========================================================================
     9. HYPERWARP & 3D TUNNEL PORTAL
     ========================================================================= */
  _renderTunnel(ctx, w, h, cx, cy, minDim, audio, colors, dt) {
    ctx.globalCompositeOperation = 'lighter';
    const rings = Math.floor(24 * Math.max(0.7, this.density));
    const sides = this.variant === 2 ? 6 : this.variant === 1 ? 8 : 48;
    const travel = this.time * 0.9;
    const freq = audio.freq;
    const fLen = freq.length;

    // Warp star streaks shooting from center
    const starCount = Math.min(this.stars.length, Math.floor(120 * this.density));
    for (let i = 0; i < starCount; i++) {
      const s = this.stars[i];
      const a = s.x * Math.PI * 2 + this.time * 0.12;
      const z = ((s.y + travel * 0.45) % 1);
      const r1 = Math.pow(z, 2.2) * minDim * 0.95;
      const r2 = Math.pow(Math.min(1, z + 0.06 + audio.bass * 0.06), 2.2) * minDim * 0.95;
      ctx.strokeStyle = rgba(colors[i % 4], z * (0.45 + audio.high * 0.45) * this.glow);
      ctx.lineWidth = (0.8 + z * 2.2) * (minDim / 900);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Receding glowing portal rings
    for (let i = 0; i < rings; i++) {
      const depth = ((i / rings) + (travel * 0.38)) % 1;
      const scale = Math.pow(depth, 2.35) * minDim * (0.95 + audio.bass * 0.22);
      const fVal = freq[(i * 6) % fLen] / 255;
      const rot = this.time * (0.35 + (this.variant === 1 ? depth * 1.4 : 0.2)) + i * 0.15;
      const driftX = Math.sin(this.time * 0.8 + depth * 3.5) * minDim * 0.08 * (1 - depth);
      const driftY = Math.cos(this.time * 0.7 + depth * 3.5) * minDim * 0.08 * (1 - depth);

      ctx.save();
      ctx.translate(cx + driftX, cy + driftY);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let v = 0; v <= sides; v++) {
        const a = (v / sides) * Math.PI * 2;
        const wobble = sides > 12 ? Math.sin(a * 6 + this.time * 3) * fVal * scale * 0.12 : 0;
        const r = scale + wobble;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (v === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = rgba(colors[i % 4], depth * (0.55 + fVal * 0.45) * this.glow);
      ctx.lineWidth = (1.2 + depth * 3.2 + audio.beat * 1.4) * (minDim / 900);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* =========================================================================
     10. SYNTHWAVE AUDIO TERRAIN & OUTRUN HORIZON
     ========================================================================= */
  _renderTerrain(ctx, w, h, cx, cy, minDim, audio, colors) {
    ctx.globalCompositeOperation = 'lighter';
    const horizonY = h * 0.46;
    const freq = audio.freq;
    const fLen = freq.length;

    // Retro-surreal striped synthwave sun
    const sunR = minDim * (0.19 + audio.subBass * 0.04);
    const sunY = horizonY - sunR * 0.25;
    const sunGrad = ctx.createLinearGradient(cx, sunY - sunR, cx, sunY + sunR);
    sunGrad.addColorStop(0, rgba(colors[3], 0.95 * this.glow));
    sunGrad.addColorStop(0.5, rgba(colors[0], 0.85 * this.glow));
    sunGrad.addColorStop(1, rgba(colors[1], 0.35 * this.glow));

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, sunY, sunR, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = sunGrad;
    ctx.fillRect(cx - sunR, sunY - sunR, sunR * 2, sunR * 2);
    // Horizontal scanline cutouts
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(6,3,16,0.72)';
    for (let s = 0; s < 7; s++) {
      const sy = sunY + sunR * (0.05 + s * 0.14);
      const sh = sunR * (0.018 + s * 0.011);
      ctx.fillRect(cx - sunR, sy, sunR * 2, sh);
    }
    ctx.restore();

    // Audio-reactive mountain ridgelines
    const ridges = 6;
    const cols = 64;
    for (let r = 0; r < ridges; r++) {
      const p = r / (ridges - 1);
      const yBase = horizonY + p * (h - horizonY) * 0.85;
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const frac = c / cols;
        const x = frac * w;
        const centerDist = Math.abs(frac - 0.5) * 2;
        const fVal = freq[Math.floor(centerDist * 90 + r * 8) % fLen] / 255;
        const valley = 0.25 + Math.pow(centerDist, 1.35) * 0.95;
        const peak = fVal * h * (0.13 + p * 0.08) * valley * (1 + audio.beat * 0.25);
        const y = yBase - peak;
        if (c === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(colors[r % 4], (0.45 + p * 0.5) * this.glow);
      ctx.lineWidth = (1.5 + p * 2.2) * (minDim / 900);
      ctx.stroke();
    }

    // Perspective glowing synth grid lines
    const vLines = 18;
    for (let i = -vLines; i <= vLines; i++) {
      const xTop = cx + i * (w * 0.032);
      const xBot = cx + i * (w * 0.18);
      ctx.strokeStyle = rgba(colors[1], (0.22 + audio.bass * 0.2) * this.glow);
      ctx.lineWidth = 1.2 * (minDim / 900);
      ctx.beginPath();
      ctx.moveTo(xTop, horizonY);
      ctx.lineTo(xBot, h);
      ctx.stroke();
    }
  }

  /* =========================================================================
     11. CELESTIAL LISSAJOUS & HARMONIC ATTRACTOR RIBBONS
     ========================================================================= */
  _renderAttractor(ctx, w, h, cx, cy, minDim, audio, colors) {
    ctx.globalCompositeOperation = 'lighter';
    const scale = minDim * (0.37 + audio.bass * 0.08);
    const ribbons = 3;
    const steps = Math.floor(260 * Math.max(0.7, this.density));
    const freq = audio.freq;
    const fLen = freq.length;

    const aFreq = this.variant === 2 ? 5 : this.variant === 1 ? 4 : 3;
    const bFreq = this.variant === 2 ? 4 : this.variant === 1 ? 3 : 2;

    for (let r = 0; r < ribbons; r++) {
      const phase = this.time * (0.65 + r * 0.18) + r * 1.15;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const fVal = freq[(i * 2 + r * 12) % fLen] / 255;
        const mod = 1 + fVal * (0.26 + audio.beat * 0.14);
        const x = cx + Math.sin(t * aFreq + phase) * Math.cos(t + r) * scale * mod;
        const y = cy + Math.sin(t * bFreq - phase * 0.8) * scale * mod;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(colors[r % 4], (0.52 + audio.energy * 0.4) * this.glow);
      ctx.lineWidth = (1.6 + audio.mid * 2.4) * (minDim / 900);
      ctx.stroke();
    }

    // Orbiting harmonic energy pearls
    for (let p = 0; p < 16; p++) {
      const t = this.time * 1.4 + (p / 16) * Math.PI * 2;
      const px = cx + Math.sin(t * aFreq + this.time) * scale * 0.92;
      const py = cy + Math.sin(t * bFreq - this.time * 0.7) * scale * 0.92;
      const rad = (4 + audio.high * 8) * (minDim / 900);
      const grad = ctx.createRadialGradient(px, py, 0, px, py, rad * 2.5);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, rgba(colors[p % 4], 0.85 * this.glow));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, rad * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* =========================================================================
     12. KALEIDO PLASMA DREAM
     ========================================================================= */
  _renderPlasma(ctx, w, h, cx, cy, minDim, audio, colors) {
    ctx.globalCompositeOperation = 'lighter';
    const blobs = Math.floor(14 * Math.max(0.7, this.density));
    for (let i = 0; i < blobs; i++) {
      const a = this.time * (0.45 + (i % 4) * 0.14) + (i / blobs) * Math.PI * 2;
      const fVal = audio.freq[(i * 9) % audio.freq.length] / 255;
      const dist = minDim * (0.12 + 0.24 * Math.sin(this.time * 0.7 + i * 1.3) + fVal * 0.15);
      const bx = cx + Math.cos(a) * dist;
      const by = cy + Math.sin(a * 1.2) * dist;
      const rad = minDim * (0.14 + fVal * 0.16 + audio.beat * 0.05);

      const grad = ctx.createRadialGradient(bx, by, 0, bx, by, rad);
      grad.addColorStop(0, rgba(colors[i % 4], (0.38 + fVal * 0.35) * this.glow));
      grad.addColorStop(0.55, rgba(colors[(i + 1) % 4], 0.12 * this.glow));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* =========================================================================
     STUDIO OVERLAY (TRACK TITLE, ARTIST, PROGRESS BAR — BAKED INTO VIDEO)
     ========================================================================= */
  _renderOverlay(ctx, w, h, minDim, overlay, colors, audio) {
    const title = overlay.title || '';
    const artist = overlay.artist || '';
    if (!title && !artist) return;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';

    const scale = minDim / 1080;
    const padX = Math.round(48 * scale);
    const titleSize = Math.max(14, Math.round(36 * scale));
    const artistSize = Math.max(11, Math.round(22 * scale));

    const yBase = overlay.position === 'top' ? Math.round(h * 0.1) : Math.round(h * 0.86);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Subtle soft shadow for legibility
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 18 * scale;

    if (title) {
      ctx.font = `600 ${titleSize}px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.fillText(title, w * 0.5, yBase, w - padX * 2);
    }

    if (artist) {
      ctx.font = `400 ${artistSize}px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.fillText(artist.toUpperCase(), w * 0.5, yBase + titleSize * 0.92, w - padX * 2);
    }

    // Minimal luminous progress line
    if (overlay.duration > 0) {
      const barW = Math.min(w * 0.56, 460 * scale);
      const barH = Math.max(2, 4 * scale);
      const bx = (w - barW) * 0.5;
      const by = yBase + titleSize * 1.65;
      const prog = Math.max(0, Math.min(1, overlay.currentTime / overlay.duration));

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, barH, barH);
      ctx.fill();

      const barGrad = ctx.createLinearGradient(bx, by, bx + barW, by);
      barGrad.addColorStop(0, rgba(colors[0], 0.95));
      barGrad.addColorStop(1, rgba(colors[1], 0.95));
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(barH, barW * prog), barH, barH);
      ctx.fill();
    }

    ctx.restore();
  }
}
