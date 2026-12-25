/**
 * MUSICA | Looks
 * A look is a finished background: scene, settings, colours and reactions, chosen by
 * hand from forms that differ clearly and palettes that suit them. Text and other
 * layers are left alone when a look is applied.
 */

import { sceneById } from './scenes.js';
import { DEFAULT_POST, sceneRef } from './project.js';
import { PALETTES } from './palettes.js';

/** Words that name a look by its colours. */
const COLOR_NAMES = {
  ember: 'Ember', tide: 'Deep Blue', moss: 'Moss', dusk: 'Dusk', mono: 'Silver', infrared: 'Infrared', glacier: 'Glacier', citrus: 'Citrus', orchid: 'Orchid', lagoon: 'Lagoon', copper: 'Copper', volt: 'Volt',
  solar: 'Solar', deepfield: 'Midnight', paper: 'Paper', porcelain: 'Porcelain', peony: 'Peony', matcha: 'Matcha',
  mirage: 'Mirage', candy: 'Candy', opal: 'Opal', acid: 'Acid', rosewater: 'Rosewater', blueprint: 'Cobalt', jade: 'Jade', apricot: 'Apricot', ultraviolet: 'Ultraviolet', gilded: 'Gilded', coralreef: 'Reef', mint: 'Mint',
};

/** scene id -> [[form name, values, extra scene settings], ...], palettes */
const FORMS = {
  arches: [[['Arches', [0.5, 0.45, 0.2, 0.5]], ['Cathedral', [0.15, 0.95, 0.1, 0.75]], ['Low Tide', [0.95, 0.12, 0.7, 0.95]]], 'dusk mirage candy tide gilded rosewater'],
  moons: [[['Lone Moon', [0, 0.75, 0.35, 0.1]], ['Moon Family', [0.9, 0.5, 0.5, 0.25]], ['Chrome Moons', [0.7, 0.6, 0.75, 1]]], 'ember mirage ultraviolet apricot opal jade'],
  portal: [[['Ring Gate', [0.1, 0.45, 0.3, 0.6]], ['Doorway', [0.5, 0, 0.2, 0.5]], ['Pyramid Gate', [0.9, 0.7, 0.5, 0.7]]], 'tide ultraviolet mirage infrared mint gilded'],
  island: [[['Drifting Isle', [0.45, 0, 0.75, 0.75]], ['Archipelago', [0.7, 0.95, 0.6, 0.35]], ['Bare Rocks', [0.95, 0.6, 0, 0.95]]], 'mirage candy lagoon opal dusk apricot'],
  clouds: [[['Cloud Sea', [0.55, 0.45, 0.5, 0.2]], ['Giant Planet', [0.35, 0.2, 1, 0.1]], ['Rising Clouds', [0.95, 0.95, 0.15, 1]]], 'orchid mirage tide candy ember opal'],
  stairs: [[['Stairs', [0.85, 0.7, 0.2, 0.8]], ['City of Steps', [0.35, 0.9, 0.6, 0.85]], ['Moving Blocks', [0.95, 0.15, 1, 0.7]]], 'candy apricot blueprint mint dusk mono'],
  mushroom: [[['Glow Forest', [0.5, 0.45, 0.5, 0.5]], ['Giant Caps', [0.2, 1, 0.2, 0.7]], ['Spore Rain', [0.9, 0.2, 1, 0.3]]], 'volt candy lagoon ember jade ultraviolet'],
  jelly: [[['Jellyfish', [0, 0.75, 0.4, 0.6]], ['Jelly Swarm', [0.95, 0.4, 0.6, 0.5]], ['Long Drifter', [0.3, 1, 1, 0.8]]], 'tide orchid coralreef ultraviolet lagoon rosewater'],
  eye: [[['Watching Eye', [0.5, 0.3, 0.4, 0.65]], ['Wide Eye', [0.9, 0.05, 0.9, 1]], ['Hypnotic Eye', [0.2, 1, 1, 0.4]]], 'dusk infrared lagoon opal acid gilded'],
  butterfly: [[['Butterfly', [0.45, 0.9, 0.12, 0.5]], ['Butterfly Cloud', [0.3, 0.05, 0.5, 0.6]], ['Moth Trio', [0.95, 0.5, 0.35, 0.9]]], 'ember coralreef orchid mint gilded candy'],
  flower: [[['Glass Lotus', [0.3, 0.6, 0.5, 0.8]], ['Open Bloom', [0.75, 1, 0.75, 0.2]], ['Sleeping Bud', [0.1, 0.12, 0.3, 0.5]]], 'rosewater tide candy coralreef jade gilded'],
  coral: [[['Coral Mind', [0.4, 0.6, 0.55, 0.5]], ['Fine Maze', [1, 0.75, 0.2, 0.9]], ['Soft Boulder', [0.05, 0.9, 1, 0.3]]], 'coralreef dusk mint infrared opal volt'],
  blackhole: [[['Black Hole', [0.55, 0.12, 0.5, 0.4]], ['Event Horizon', [1, 0.75, 0.9, 0.2]], ['Thin Halo', [0.05, 0.02, 0.1, 1]]], 'ember tide ultraviolet gilded acid mono'],
  ringed: [[['Ringed Planet', [0.45, 0.6, 0.3, 0.45]], ['Gas Giant', [1, 0, 0.6, 1]], ['Great Rings', [0.1, 1, 0.9, 0.2]]], 'apricot tide mirage orchid mint copper'],
  infinity: [[['Infinity Room', [0.4, 0.5, 0.15, 0.2]], ['Pearl Rain', [1, 0.15, 0, 0]], ['Giant Spheres', [0.05, 1, 0.6, 0.7]]], 'candy glacier volt coralreef gilded mirage'],
  ribbon: [[['Endless Ribbon', [0.35, 0.5, 0.3, 0.5]], ['Single Twist', [0, 1, 0, 0]], ['Tangled Silk', [1, 0.25, 1, 0.9]]], 'orchid candy blueprint citrus coralreef opal'],
  cubes: [[['Breaking Cube', [0.6, 0.5, 0.25, 0.35]], ['Chrome Block', [0.3, 0.1, 0.1, 1]], ['Soft Explosion', [1, 1, 1, 0.2]]], 'lagoon infrared mono candy ultraviolet apricot'],
  bubbles: [[['Soap Bubbles', [0.6, 0.45, 0.5, 0.5]], ['Giant Bubble', [0, 1, 0.3, 0.2]], ['Bubble Bath', [1, 0.15, 0.8, 0.9]]], 'opal volt candy tide mirage coralreef'],
  melt: [[['Melting Paint', [0.4, 0.5, 0.5, 0.6]], ['Thick Syrup', [0.02, 0.35, 1, 1]], ['Fine Drips', [1, 1, 0.3, 0.3]]], 'candy infrared acid blueprint gilded mint'],
  gyroid: [[['Living Cavern', [0.6, 0.35, 0.3, 0.5]], ['Bone Tunnel', [0.95, 0.1, 0.8, 0.9]], ['Soft Chamber', [0.25, 0.7, 0.1, 0.3]]], 'dusk mint infrared ultraviolet gilded coralreef'],
  stained: [[['Stained Glass', [0.35, 0.45, 0.35, 0.5]], ['Rose Window', [0.8, 1, 0.15, 0.9]], ['Shattered', [0.05, 0, 0.8, 0.7]]], 'ember coralreef ultraviolet lagoon gilded candy'],
  paper: [[['Paper Cave', [0.5, 0.45, 0.45, 0]], ['Paper Hills', [0.6, 0.6, 0.5, 1]], ['Paper Rings', [1, 0.2, 0, 0]]], 'candy dusk blueprint apricot mint tide'],

  silk: [[['Silk', [0.1, 0.5, 0.45, 0.5]], ['Satin Folds', [0.7, 0.5, 0.9, 0.9]]], 'ember glacier rosewater gilded'],
  mercury: [[['Liquid Metal', [0.2, 0.4, 0.6, 0.5]], ['Quicksilver', [0.9, 0.95, 0.2, 1]]], 'mono orchid candy gilded'],
  ink: [[['Ink Drop', [0.5, 0.35, 0.6, 0.7]], ['Ink Bloom', [0.8, 0.8, 1, 0.3]]], 'paper porcelain tide infrared'],
  iridescent: [[['Oil Film', [0.4, 0.35, 0.5, 0.5]], ['Marbled Oil', [0.9, 0.7, 1, 0.9]]], 'opal volt acid coralreef'],
  mesh: [[['Soft Gradient', [0.2, 0.4, 0.4, 0.4]], ['Grainy Gradient', [0.6, 0.8, 0.9, 0.9]]], 'candy apricot tide peony'],
  fluted: [[['Fluted Glass', [0.4, 0.5, 0.45, 0]], ['Slanted Glass', [0.75, 0.7, 0.9, 0.6]]], 'ember blueprint rosewater mint'],
  aurora: [[['Aurora', [0.4, 0.5, 0.45, 0.3]], ['Tall Aurora', [0.9, 1, 0.8, 0.3]]], 'lagoon orchid mint ultraviolet'],
  nebula: [[['Nebula', [0.55, 0.4, 0.5, 0.3]], ['Swirling Nebula', [0.8, 0.7, 0.9, 1]]], 'ultraviolet ember tide coralreef'],
  beams: [[['Stage Lights', [0.5, 0.4, 0.55, 0.5]], ['Laser Fan', [1, 0.9, 0.8, 0.5]]], 'infrared volt tide citrus'],
  hyperspace: [[['Hyperspace', [0.55, 0.5, 0.5, 0.5]], ['Warp Speed', [1, 1, 0.8, 0.9]]], 'tide mono ultraviolet ember'],
  halo: [[['Echo Halo', [0.6, 0.35, 0.5, 0.3]], ['Wide Halo', [1, 0.9, 0.9, 0.9]]], 'mono orchid citrus lagoon'],
  ridge: [[['Ridgelines', [0.5, 0.6, 0.6, 0.45]], ['Sharp Ridges', [1, 0.9, 1, 0.9]]], 'mono ember paper tide'],
  strings: [[['Strings', [0.5, 0.35, 0.5, 0.5]], ['Full Orchestra', [1, 0.9, 0.9, 0.2]]], 'gilded glacier orchid mint'],
  halftone: [[['Halftone', [0.4, 0.55, 0.4, 0.5]], ['Bold Dots', [0.05, 0.9, 0.8, 0.2]]], 'paper infrared candy blueprint'],
  contour: [[['Contours', [0.4, 0.45, 0.5, 0.35]], ['Topography', [0.95, 0.7, 0.9, 0.8]]], 'moss paper apricot tide'],
  orb: [[['Voice Orb', [0.4, 0.45, 0.5, 0.5]], ['Plasma Orb', [1, 0.8, 1, 0.9]]], 'tide candy infrared mint'],
  swarm: [[['Swarm', [0.5, 0.6, 0.5, 0]], ['Particle Storm', [0.9, 0.9, 1, 0.6]]], 'lagoon mono ember ultraviolet'],
  galaxy: [[['Galaxy', [0.6, 0.6, 0.45, 0.25]], ['Tight Spiral', [0.9, 0.8, 0.95, 0.7]]], 'orchid tide gilded coralreef'],
  fractal: [[['Fractal Bloom', [0.4, 0.45, 0.4, 0.4]], ['Crystal Fractal', [0.6, 0.75, 0.75, 0.7]]], 'volt ember mint candy'],
  terrain: [[['Soundscape', [0.35, 0.3, 0.5, 0.8]], ['Night Drive', [0.8, 0.1, 0.9, 1]]], 'dusk volt candy infrared'],
  tunnel: [[['Tunnel', [0.4, 0.45, 0.35, 0.6]], ['Twisted Tunnel', [0.8, 0.8, 1, 0.2]]], 'ultraviolet infrared mint mono'],
  pillars: [[['Pillars', [0.35, 0.45, 0.5, 0.3]], ['City Pulse', [0.9, 0.9, 0.8, 0.6]]], 'lagoon ember mono candy'],
};

const CATEGORY = {
  'Dream worlds': 'worlds', Living: 'living', Cosmic: 'cosmic', Sculpture: 'sculpture', Flow: 'liquid', Atmosphere: 'cosmic', Spectrum: 'spectrum', Form: 'sculpture', World: 'worlds',
};
export const LOOK_CATEGORIES = [
  ['worlds', 'Dream worlds'], ['living', 'Living things'], ['cosmic', 'Cosmic'], ['sculpture', 'Sculptures'], ['liquid', 'Liquid'], ['spectrum', 'Sound shapes'],
];

function build() {
  const out = [];
  for (const [scene, [forms, palettes]] of Object.entries(FORMS)) {
    const def = sceneById(scene);
    const pals = palettes.split(' ');
    forms.forEach(([name, values, over], i) => {
      pals.forEach((_, j) => {
        // Each form starts on a different palette, so neighbours never match.
        const palette = pals[(j + i * 2) % pals.length];
        out.push({
          id: `${scene}-${i}-${palette}`, name: `${COLOR_NAMES[palette]} ${name}`, form: name, scene, values, palette, over,
          category: CATEGORY[def.group], order: j * 100 + i, tags: `${def.tags} ${PALETTES[palette].tags}`, energy: def.energy, post: def.post,
        });
      });
    });
  }
  return out;
}

export const LOOKS = build();
const BY_ID = new Map(LOOKS.map((l) => [l.id, l]));
export const lookById = (id) => BY_ID.get(id) || null;

const b = (source, target, amount, smooth) => ({ source, target, amount, invert: false, smooth });

/** The background parts of a project for this look. */
export function lookParts(look) {
  const calm = look.energy[1] < 0.78;
  return {
    scene: sceneRef(look.scene, { values: [...look.values], speed: calm ? 0.9 : 1.05, ...look.over }),
    palette: { id: look.palette },
    post: { ...DEFAULT_POST, ...look.post },
    bindings: [b('subBass', 'zoom', calm ? 0.14 : 0.24, 0.3), b('energy', 'warp', calm ? 0.3 : 0.45, 0.6), ...(calm ? [] : [b('beat', 'glow', 0.25, 0.25)])],
  };
}

/** Rank looks for a song profile; stable, and spreads scenes out so rows stay varied. */
export function rankLooks(profile, tags = {}) {
  const e = profile?.arousal ?? 0.5;
  const scored = LOOKS.map((l) => {
    const [lo, hi] = l.energy;
    const miss = e < lo ? lo - e : e > hi ? e - hi : 0;
    let s = -miss * 6;
    for (const t of new Set(l.tags.split(' '))) s += (tags[t] || 0) * 0.5;
    return [l, s];
  }).sort((a, z) => z[1] - a[1] || a[0].order - z[0].order);
  const seen = {};
  return scored.map(([l, s]) => {
    seen[l.scene] = (seen[l.scene] || 0) + 1;
    return [l, s - seen[l.scene] * 0.9];
  }).sort((a, z) => z[1] - a[1]).map(([l]) => l);
}

/** Layout of the pre-rendered previews in looks/NN.webp. */
export const SHEET = { w: 208, h: 260, cols: 5, rows: 5 };

/** Changes whenever the previews need baking again. */
export function looksKey() {
  let k = 2166136261;
  const seen = new Set();
  for (const l of LOOKS) {
    const src = seen.has(l.scene) ? '' : sceneById(l.scene).source;
    seen.add(l.scene);
    for (const ch of `${l.id}${l.values}${JSON.stringify(l.over || '')}${PALETTES[l.palette].bg}${PALETTES[l.palette].colors}${src}`) k = Math.imul(k ^ ch.charCodeAt(0), 16777619);
  }
  return (k >>> 0).toString(36);
}
