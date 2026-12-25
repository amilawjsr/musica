/**
 * MUSICA | Colour palettes
 * Every palette is a background plus four ordered colours. Layers and scenes refer
 * to palette slots rather than fixed colours, so one swap recolours the whole design.
 */

import { PALETTES as CLASSIC } from './presets.js';

const p = (name, tags, bg, ...colors) => ({ name, tags, bg, colors });

const MODERN = {
  ember: p('Ember', 'warm dark intense', '#0d0705', '#ff5a1f', '#ffb259', '#b3122a', '#ffe9cf'),
  tide: p('Tide', 'cool dark calm', '#04101a', '#1f7ae0', '#5fe0d8', '#0b3a75', '#e6fbff'),
  moss: p('Moss', 'natural dark calm', '#080d09', '#7fa650', '#d9e8a0', '#2f5d3a', '#f4f0d8'),
  dusk: p('Dusk', 'warm dreamy dark', '#120b1c', '#ff7a59', '#ffc48c', '#6a3fa0', '#ffeede'),
  mono: p('Mono', 'mono dark minimal', '#070708', '#f4f4f2', '#a5a6a8', '#55575b', '#ffffff'),
  infrared: p('Infrared', 'warm dark intense', '#09030a', '#ff2d55', '#ff8a3c', '#7a0bc0', '#ffe14d'),
  glacier: p('Glacier', 'cool dark minimal', '#070b10', '#b9d7ea', '#6f9fc8', '#33506e', '#f7fbff'),
  citrus: p('Citrus', 'bright playful dark', '#0d0f05', '#d7f205', '#ff9d00', '#4e8c0a', '#fbffe0'),
  orchid: p('Orchid', 'dreamy dark neon', '#0e0613', '#e667c8', '#8f7bff', '#5b1b6e', '#ffd9f3'),
  lagoon: p('Lagoon', 'cool bright dark', '#03110f', '#00c2a0', '#a7f070', '#036672', '#effff4'),
  copper: p('Copper', 'warm vintage dark', '#0f0a07', '#c9743f', '#e9b48a', '#5a3423', '#fbeede'),
  volt: p('Volt', 'neon futuristic dark', '#05060d', '#4d5bff', '#00f0b5', '#b517ff', '#f1f4ff'),
  sunroom: p('Sunroom', 'warm bright playful', '#1a0f08', '#ffb400', '#ff6f3c', '#e83f6f', '#fff4d6'),
  deepfield: p('Deep Field', 'cool space dark', '#04050c', '#3f6bd9', '#f2a65a', '#6b2d5c', '#e9ecff'),
  paper: p('Paper', 'light minimal mono', '#f3f0e8', '#1b1b1a', '#d9482b', '#8b877c', '#1b1b1a'),
  porcelain: p('Porcelain', 'light cool minimal', '#eef1f4', '#1d4ed8', '#7ba7e0', '#0b1a33', '#0b1a33'),
  peony: p('Peony', 'light warm dreamy', '#fbeeec', '#e0496b', '#f5a08c', '#8c2f5b', '#43172e'),
  matcha: p('Matcha', 'light natural calm', '#f0f1e4', '#5e7c3a', '#b9c97a', '#2b3d22', '#1f2a18'),
  mirage: p('Mirage', 'warm dreamy surreal dark', '#0a1030', '#ff8f6b', '#ffd59a', '#1c8c9e', '#fff1e0'),
  candy: p('Candy', 'playful bright dreamy dark', '#1b0b2e', '#ff6fb5', '#ffd166', '#5b5bf0', '#fff0fa'),
  opal: p('Opal', 'dreamy calm cool dark', '#0d1420', '#8fd8d2', '#ffc7d9', '#7f7bd6', '#fbfdff'),
  acid: p('Acid', 'neon psychedelic intense dark', '#07070b', '#c6ff00', '#ff2fd0', '#2a18c9', '#f6ffd8'),
  rosewater: p('Rosewater', 'light warm dreamy romantic', '#f6e7e4', '#e58a9a', '#f7c9a9', '#9a6f9e', '#4a2438'),
  blueprint: p('Cobalt', 'cool bold graphic dark', '#060b2a', '#2f5bff', '#ff7a3d', '#1a2a8f', '#eaf0ff'),
  jade: p('Jade', 'natural elegant dark cool', '#03120f', '#12b886', '#f3d27a', '#0b5563', '#eafff5'),
  apricot: p('Apricot', 'warm bright dreamy', '#2a1023', '#ff9f5a', '#ffe0a3', '#d1495b', '#fff6e6'),
  ultraviolet: p('Ultraviolet', 'neon club dark space', '#080414', '#8a3ffc', '#ff5fa2', '#2b1a8a', '#eee4ff'),
  gilded: p('Gilded', 'elegant warm dark luxury', '#0a0a0c', '#d4a24c', '#ffe8b0', '#3c4a5e', '#fffaf0'),
  coralreef: p('Reef', 'warm natural playful dark', '#031824', '#ff6b5e', '#ffd3a8', '#0f8b8d', '#f2fffb'),
  mint: p('Mint', 'light calm natural clean', '#e6f4ec', '#2fa98c', '#ffb59e', '#2f5f73', '#12302f'),
};

const CLASSIC_TAGS = {
  nebula: 'dark neon space', abyss: 'dark neon cool', solar: 'dark warm intense', aurora: 'dark cool natural',
  prism: 'dark neon playful', noir: 'dark mono minimal', vaporwave: 'dark neon vintage', sakura: 'dark dreamy warm',
  emerald_gold: 'dark natural warm', crimson_void: 'dark warm intense', arctic_ice: 'dark cool calm', cyber_acid: 'dark neon futuristic',
};

const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

export const PALETTES = { ...MODERN };
for (const [id, c] of Object.entries(CLASSIC)) {
  PALETTES[id] = { name: c.name, tags: CLASSIC_TAGS[id], bg: toHex(c.bg), colors: c.colors.map(toHex) };
}

export function hexToRgb(hex) {
  const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(rgb) {
  return toHex(rgb.map((v) => Math.max(0, Math.min(255, v))));
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const isLight = (palette) => luminance(palette.bg) > 0.4;

/** Resolve a project palette reference ({ id } or { id: 'custom', bg, colors }). */
export function resolvePalette(ref) {
  if (ref?.id === 'custom' && Array.isArray(ref.colors) && ref.colors.length === 4) {
    return { name: 'Custom', tags: '', bg: ref.bg || '#08080a', colors: ref.colors };
  }
  return PALETTES[ref?.id] || PALETTES.ember;
}

/** Layer colour token ('c1'..'c4', 'fg', 'bg') or a literal hex. */
export function resolveColor(token, palette) {
  switch (token) {
    case 'c1': return palette.colors[0];
    case 'c2': return palette.colors[1];
    case 'c3': return palette.colors[2];
    case 'c4': return palette.colors[3];
    case 'bg': return palette.bg;
    case 'fg': return isLight(palette) ? '#111111' : '#ffffff';
    default: return /^#[0-9a-f]{6}$/i.test(token) ? token : palette.colors[0];
  }
}

export function mixHex(a, b, t) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
}

/** Build a palette from artwork pixels: k-means, then order by vividness. */
export function paletteFromPixels(data) {
  const px = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128) px.push([data[i], data[i + 1], data[i + 2]]);
  if (px.length < 8) return null;
  const K = 7;
  let centers = Array.from({ length: K }, (_, i) => [...px[Math.floor(((i + 0.5) / K) * px.length)]]);
  let counts = [];
  for (let it = 0; it < 10; it++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (const c of px) {
      let best = 0;
      let bd = Infinity;
      for (let k = 0; k < K; k++) {
        const m = centers[k];
        const d = (c[0] - m[0]) ** 2 + (c[1] - m[1]) ** 2 + (c[2] - m[2]) ** 2;
        if (d < bd) {
          bd = d;
          best = k;
        }
      }
      const s = sums[best];
      s[0] += c[0];
      s[1] += c[1];
      s[2] += c[2];
      s[3]++;
    }
    counts = sums.map((s) => s[3]);
    centers = sums.map((s, k) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : centers[k]));
  }
  const info = centers.map((c, k) => {
    const max = Math.max(...c);
    const min = Math.min(...c);
    return { hex: toHex(c), lum: luminance(toHex(c)), sat: max ? (max - min) / max : 0, share: counts[k] / px.length };
  }).filter((c) => c.share > 0.004);
  const dark = [...info].sort((a, b) => a.lum - b.lum)[0];
  const bg = mixHex(dark.hex, '#060608', dark.lum > 0.02 ? 0.82 : 0.4);
  const vivid = info.filter((c) => c.lum > 0.03).sort((a, b) => b.sat * Math.sqrt(b.lum + 0.05) - a.sat * Math.sqrt(a.lum + 0.05));
  const colors = vivid.slice(0, 3).map((c) => (c.lum < 0.12 ? mixHex(c.hex, '#ffffff', 0.25) : c.hex));
  while (colors.length < 3) colors.push(mixHex(colors[0] || '#8a8a8a', '#ffffff', 0.3 * colors.length));
  colors.push(mixHex([...info].sort((a, b) => b.lum - a.lum)[0].hex, '#ffffff', 0.5));
  return { id: 'custom', bg, colors };
}
