/**
 * MUSICA v2 — 120 Curated Surreal Visualization Presets & 12 Palettes
 * Spans 12 core generative engines and 10 browsable categories.
 */

export const PALETTES = {
  nebula: {
    name: 'Nebula Dream',
    bg: [6, 3, 16],
    colors: [[139, 92, 246], [6, 182, 212], [236, 72, 153], [251, 191, 36]],
  },
  abyss: {
    name: 'Cyber Abyss',
    bg: [2, 7, 18],
    colors: [[0, 245, 212], [255, 42, 133], [59, 130, 246], [168, 85, 247]],
  },
  solar: {
    name: 'Solar Gold',
    bg: [12, 4, 5],
    colors: [[255, 107, 0], [255, 30, 86], [255, 209, 102], [255, 243, 214]],
  },
  aurora: {
    name: 'Emerald Aurora',
    bg: [3, 10, 13],
    colors: [[16, 185, 129], [34, 211, 238], [129, 140, 248], [192, 132, 252]],
  },
  prism: {
    name: 'Prismatic Holo',
    bg: [6, 4, 15],
    dynamic: true,
    colors: [[244, 63, 94], [250, 204, 21], [45, 212, 191], [168, 85, 247]],
  },
  noir: {
    name: 'Liquid Silver',
    bg: [5, 5, 8],
    colors: [[248, 250, 252], [203, 213, 225], [148, 163, 184], [226, 232, 240]],
  },
  vaporwave: {
    name: 'Synth Vapor',
    bg: [12, 4, 24],
    colors: [[255, 77, 184], [0, 229, 255], [155, 93, 229], [254, 228, 64]],
  },
  sakura: {
    name: 'Sakura Mist',
    bg: [15, 6, 14],
    colors: [[255, 133, 162], [255, 194, 209], [199, 125, 255], [255, 238, 242]],
  },
  emerald_gold: {
    name: 'Jade Empire',
    bg: [3, 11, 9],
    colors: [[16, 185, 129], [245, 158, 11], [52, 211, 153], [253, 230, 138]],
  },
  crimson_void: {
    name: 'Crimson Void',
    bg: [11, 2, 6],
    colors: [[239, 68, 68], [244, 63, 94], [251, 146, 60], [254, 202, 202]],
  },
  arctic_ice: {
    name: 'Arctic Crystal',
    bg: [3, 9, 18],
    colors: [[125, 211, 252], [56, 189, 248], [224, 242, 254], [165, 180, 252]],
  },
  cyber_acid: {
    name: 'Acid Matrix',
    bg: [4, 10, 6],
    colors: [[163, 230, 53], [34, 211, 238], [250, 204, 21], [74, 222, 128]],
  },
};

export const CATEGORIES = [
  { id: 'all', name: 'All (120)' },
  { id: 'cosmic', name: 'Cosmic' },
  { id: 'organic', name: 'Abyss & Organic' },
  { id: 'sacred', name: 'Sacred Geometry' },
  { id: 'liquid', name: 'Liquid & Metal' },
  { id: 'aurora', name: 'Aurora & Sky' },
  { id: 'quantum', name: 'Quantum & Cyber' },
  { id: 'prism', name: 'Prism & Crystal' },
  { id: 'eclipse', name: 'Eclipse & Fire' },
  { id: 'warp', name: 'Hyperwarp' },
  { id: 'synth', name: 'Synth & Attractors' },
];

/**
 * Helper to generate 120 richly configured, distinct visual presets.
 */
function buildPresets() {
  const specs = [
    // 1. COSMIC (12)
    ['cosmic-nebula', 'Cosmic Nebula', 'cosmic', 'nebula', 'nebula', '✦', { variant: 0, speed: 1.0, density: 1.1, trail: 0.80, glow: 1.15 }],
    ['andromeda-spiral', 'Andromeda Spiral', 'cosmic', 'nebula', 'arctic_ice', '✦', { variant: 1, speed: 1.25, density: 1.4, trail: 0.84, glow: 1.2 }],
    ['supernova-bloom', 'Supernova Bloom', 'cosmic', 'nebula', 'solar', '✹', { variant: 2, speed: 1.35, density: 1.3, trail: 0.72, glow: 1.4 }],
    ['velvet-quasar', 'Velvet Quasar', 'cosmic', 'nebula', 'sakura', '✧', { variant: 3, speed: 0.85, density: 1.2, trail: 0.88, glow: 1.1 }],
    ['holo-galaxy', 'Hologram Galaxy', 'cosmic', 'nebula', 'prism', '✦', { variant: 0, speed: 1.1, density: 1.35, trail: 0.78, glow: 1.25, kaleidoscope: 4 }],
    ['void-vortex', 'Event Horizon', 'cosmic', 'nebula', 'crimson_void', '◉', { variant: 2, speed: 1.5, density: 1.5, trail: 0.82, glow: 1.3 }],
    ['stardust-drift', 'Stardust Drift', 'cosmic', 'nebula', 'noir', '⋆', { variant: 1, speed: 0.65, density: 1.2, trail: 0.90, glow: 1.0 }],
    ['emerald-cosmos', 'Emerald Cosmos', 'cosmic', 'nebula', 'emerald_gold', '✦', { variant: 3, speed: 1.0, density: 1.25, trail: 0.80, glow: 1.2 }],
    ['vapor-nebula', 'Vaporwave Nebula', 'cosmic', 'nebula', 'vaporwave', '✧', { variant: 0, speed: 1.15, density: 1.15, trail: 0.76, glow: 1.3 }],
    ['pulsar-echo', 'Pulsar Echo', 'cosmic', 'nebula', 'abyss', '◎', { variant: 2, speed: 1.4, density: 1.0, trail: 0.68, glow: 1.35 }],
    ['twin-spiral', 'Twin Spiral Mirror', 'cosmic', 'nebula', 'aurora', '✦', { variant: 1, speed: 1.05, density: 1.2, trail: 0.82, glow: 1.2, mirror: true }],
    ['astral-maelstrom', 'Astral Maelstrom', 'cosmic', 'nebula', 'cyber_acid', '✺', { variant: 3, speed: 1.6, density: 1.45, trail: 0.86, glow: 1.25 }],

    // 2. ABYSS & ORGANIC (12)
    ['bioluminescent-abyss', 'Bioluminescent Abyss', 'organic', 'jellyfish', 'abyss', '✿', { variant: 0, speed: 1.0, density: 1.0, trail: 0.78, glow: 1.2 }],
    ['deep-medusa', 'Midnight Medusa', 'organic', 'jellyfish', 'nebula', '✿', { variant: 1, speed: 0.8, density: 1.2, trail: 0.85, glow: 1.25 }],
    ['sakura-jelly', 'Sakura Drifters', 'organic', 'jellyfish', 'sakura', '❀', { variant: 0, speed: 0.75, density: 1.1, trail: 0.84, glow: 1.1 }],
    ['electric-reef', 'Electric Reef', 'organic', 'jellyfish', 'prism', '✿', { variant: 2, speed: 1.25, density: 1.3, trail: 0.72, glow: 1.35 }],
    ['golden-tentacles', 'Golden Tentacles', 'organic', 'jellyfish', 'solar', '❁', { variant: 1, speed: 0.95, density: 1.15, trail: 0.80, glow: 1.2 }],
    ['arctic-bloom', 'Arctic Sea Bloom', 'organic', 'jellyfish', 'arctic_ice', '❄', { variant: 0, speed: 0.7, density: 1.0, trail: 0.88, glow: 1.15 }],
    ['phantom-swarm', 'Phantom Swarm', 'organic', 'jellyfish', 'noir', '✿', { variant: 2, speed: 1.1, density: 1.5, trail: 0.82, glow: 1.0 }],
    ['emerald-spores', 'Emerald Spores', 'organic', 'jellyfish', 'emerald_gold', '❀', { variant: 1, speed: 0.9, density: 1.4, trail: 0.80, glow: 1.2 }],
    ['crimson-leviathan', 'Crimson Leviathan', 'organic', 'jellyfish', 'crimson_void', '❁', { variant: 2, speed: 1.3, density: 1.2, trail: 0.76, glow: 1.3 }],
    ['mirrored-medusa', 'Mirrored Medusa', 'organic', 'jellyfish', 'vaporwave', '✿', { variant: 0, speed: 1.0, density: 1.0, trail: 0.80, glow: 1.25, mirror: true }],
    ['acid-plankton', 'Acid Plankton', 'organic', 'jellyfish', 'cyber_acid', '❀', { variant: 1, speed: 1.35, density: 1.5, trail: 0.74, glow: 1.3 }],
    ['kaleido-coral', 'Kaleido Coral', 'organic', 'jellyfish', 'aurora', '✿', { variant: 2, speed: 0.9, density: 1.1, trail: 0.82, glow: 1.2, kaleidoscope: 6 }],

    // 3. SACRED GEOMETRY (12)
    ['sacred-mandala', 'Sacred Hyper-Mandala', 'sacred', 'mandala', 'nebula', '❂', { variant: 0, folds: 12, speed: 1.0, density: 1.0, trail: 0.78, glow: 1.15 }],
    ['lotus-16', 'Celestial 16-Lotus', 'sacred', 'mandala', 'sakura', '❂', { variant: 1, folds: 16, speed: 0.8, density: 1.2, trail: 0.84, glow: 1.2 }],
    ['solar-chakra', 'Solar Chakra', 'sacred', 'mandala', 'solar', '☀', { variant: 0, folds: 10, speed: 1.15, density: 1.1, trail: 0.74, glow: 1.35 }],
    ['prism-kaleido', 'Prismatic Mandala', 'sacred', 'mandala', 'prism', '❂', { variant: 2, folds: 14, speed: 1.2, density: 1.2, trail: 0.76, glow: 1.3 }],
    ['jade-temple', 'Jade Temple Wheel', 'sacred', 'mandala', 'emerald_gold', '❂', { variant: 1, folds: 8, speed: 0.75, density: 1.0, trail: 0.86, glow: 1.2 }],
    ['obsidian-sigil', 'Obsidian Sigil', 'sacred', 'mandala', 'noir', '☸', { variant: 2, folds: 12, speed: 0.9, density: 1.1, trail: 0.82, glow: 1.05 }],
    ['cyber-rosette', 'Cyber Rosette', 'sacred', 'mandala', 'abyss', '❂', { variant: 0, folds: 18, speed: 1.35, density: 1.3, trail: 0.70, glow: 1.3 }],
    ['crimson-yantra', 'Crimson Yantra', 'sacred', 'mandala', 'crimson_void', '✴', { variant: 2, folds: 6, speed: 1.25, density: 1.0, trail: 0.78, glow: 1.35 }],
    ['ice-snowflake', 'Fractal Snowflake', 'sacred', 'mandala', 'arctic_ice', '❄', { variant: 1, folds: 6, speed: 0.7, density: 1.2, trail: 0.85, glow: 1.2 }],
    ['vapor-sunburst', 'Vapor Sunburst', 'sacred', 'mandala', 'vaporwave', '❂', { variant: 0, folds: 12, speed: 1.1, density: 1.15, trail: 0.76, glow: 1.25 }],
    ['acid-hypnosis', 'Acid Hypnosis', 'sacred', 'mandala', 'cyber_acid', '◎', { variant: 2, folds: 20, speed: 1.45, density: 1.3, trail: 0.72, glow: 1.3 }],
    ['aurora-compass', 'Aurora Star Compass', 'sacred', 'mandala', 'aurora', '✦', { variant: 1, folds: 8, speed: 0.95, density: 1.1, trail: 0.84, glow: 1.2 }],

    // 4. LIQUID & METAL (12)
    ['liquid-ferrofluid', 'Liquid Ferrofluid', 'liquid', 'ferrofluid', 'abyss', '◈', { variant: 0, speed: 1.0, density: 1.0, trail: 0.76, glow: 1.15 }],
    ['chrome-mercury', 'Chrome Mercury', 'liquid', 'ferrofluid', 'noir', '◈', { variant: 1, speed: 0.9, density: 1.2, trail: 0.82, glow: 1.1 }],
    ['molten-gold', 'Molten Gold Core', 'liquid', 'ferrofluid', 'solar', '◈', { variant: 0, speed: 1.15, density: 1.1, trail: 0.74, glow: 1.35 }],
    ['oil-slick-holo', 'Iridescent Oil Slick', 'liquid', 'ferrofluid', 'prism', '◈', { variant: 2, speed: 1.1, density: 1.3, trail: 0.80, glow: 1.3 }],
    ['venom-symbiote', 'Venom Symbiote', 'liquid', 'ferrofluid', 'crimson_void', '◈', { variant: 2, speed: 1.4, density: 1.2, trail: 0.72, glow: 1.25 }],
    ['violet-mercury', 'Violet Quicksilver', 'liquid', 'ferrofluid', 'nebula', '◈', { variant: 1, speed: 1.0, density: 1.15, trail: 0.78, glow: 1.2 }],
    ['jade-mercury', 'Jade Liquid Orb', 'liquid', 'ferrofluid', 'emerald_gold', '◈', { variant: 0, speed: 0.85, density: 1.1, trail: 0.84, glow: 1.2 }],
    ['glacier-droplet', 'Glacier Droplet', 'liquid', 'ferrofluid', 'arctic_ice', '◈', { variant: 1, speed: 0.8, density: 1.0, trail: 0.86, glow: 1.15 }],
    ['vapor-chrome', 'Vaporwave Chrome', 'liquid', 'ferrofluid', 'vaporwave', '◈', { variant: 2, speed: 1.2, density: 1.25, trail: 0.75, glow: 1.3 }],
    ['rose-metal', 'Rose Gold Fluid', 'liquid', 'ferrofluid', 'sakura', '◈', { variant: 0, speed: 0.9, density: 1.1, trail: 0.82, glow: 1.15 }],
    ['acid-plasma-orb', 'Acid Magnetic Orb', 'liquid', 'ferrofluid', 'cyber_acid', '◈', { variant: 2, speed: 1.35, density: 1.35, trail: 0.70, glow: 1.3 }],
    ['kaleido-mercury', 'Kaleido Mercury', 'liquid', 'ferrofluid', 'aurora', '◈', { variant: 1, speed: 1.05, density: 1.1, trail: 0.78, glow: 1.2, kaleidoscope: 4 }],

    // 5. AURORA & SKY (12)
    ['ethereal-aurora', 'Ethereal Aurora', 'aurora', 'aurora', 'aurora', '〰', { variant: 0, speed: 1.0, density: 1.0, trail: 0.78, glow: 1.15 }],
    ['arctic-borealis', 'Arctic Borealis', 'aurora', 'aurora', 'arctic_ice', '〰', { variant: 1, speed: 0.8, density: 1.2, trail: 0.84, glow: 1.2 }],
    ['nebula-curtains', 'Nebula Silk Curtains', 'aurora', 'aurora', 'nebula', '〰', { variant: 0, speed: 1.05, density: 1.15, trail: 0.80, glow: 1.25 }],
    ['sunset-silk', 'Sunset Silk Waves', 'aurora', 'aurora', 'solar', '〰', { variant: 2, speed: 0.9, density: 1.0, trail: 0.82, glow: 1.2 }],
    ['vapor-horizon', 'Vaporwave Sky', 'aurora', 'aurora', 'vaporwave', '〰', { variant: 1, speed: 1.2, density: 1.1, trail: 0.76, glow: 1.3 }],
    ['sakura-clouds', 'Sakura Twilight', 'aurora', 'aurora', 'sakura', '〰', { variant: 0, speed: 0.75, density: 1.1, trail: 0.86, glow: 1.1 }],
    ['rainbow-veil', 'Prismatic Sky Veil', 'aurora', 'aurora', 'prism', '〰', { variant: 2, speed: 1.15, density: 1.25, trail: 0.78, glow: 1.3 }],
    ['jade-mist', 'Jade Mountain Mist', 'aurora', 'aurora', 'emerald_gold', '〰', { variant: 1, speed: 0.85, density: 1.1, trail: 0.84, glow: 1.15 }],
    ['blood-sky', 'Crimson Storm Sky', 'aurora', 'aurora', 'crimson_void', '〰', { variant: 2, speed: 1.35, density: 1.2, trail: 0.74, glow: 1.3 }],
    ['silver-tide', 'Silver Moon Tide', 'aurora', 'aurora', 'noir', '〰', { variant: 0, speed: 0.7, density: 1.0, trail: 0.88, glow: 1.05 }],
    ['cyber-waves', 'Neon Acid Waves', 'aurora', 'aurora', 'cyber_acid', '〰', { variant: 2, speed: 1.3, density: 1.25, trail: 0.72, glow: 1.3 }],
    ['mirrored-aurora', 'Mirrored Aurora', 'aurora', 'aurora', 'abyss', '〰', { variant: 1, speed: 1.0, density: 1.15, trail: 0.80, glow: 1.25, mirror: true }],

    // 6. QUANTUM & CYBER (12)
    ['quantum-web', 'Quantum Neural Web', 'quantum', 'quantum', 'abyss', '⬡', { variant: 0, speed: 1.0, density: 1.0, trail: 0.76, glow: 1.2 }],
    ['synapse-storm', 'Synapse Storm', 'quantum', 'quantum', 'nebula', '⬡', { variant: 1, speed: 1.35, density: 1.35, trail: 0.72, glow: 1.3 }],
    ['matrix-lattice', 'Acid Matrix Lattice', 'quantum', 'quantum', 'cyber_acid', '⬡', { variant: 0, speed: 1.25, density: 1.4, trail: 0.74, glow: 1.25 }],
    ['holo-constellation', 'Holo Constellation', 'quantum', 'quantum', 'prism', '⬡', { variant: 2, speed: 1.1, density: 1.2, trail: 0.80, glow: 1.3 }],
    ['gold-cortex', 'Golden Cortex', 'quantum', 'quantum', 'solar', '⬡', { variant: 1, speed: 0.95, density: 1.15, trail: 0.82, glow: 1.25 }],
    ['arctic-mesh', 'Arctic Star Mesh', 'quantum', 'quantum', 'arctic_ice', '⬡', { variant: 0, speed: 0.8, density: 1.1, trail: 0.85, glow: 1.15 }],
    ['noir-geometry', 'Monochrome Graph', 'quantum', 'quantum', 'noir', '⬡', { variant: 2, speed: 0.9, density: 1.25, trail: 0.80, glow: 1.0 }],
    ['crimson-network', 'Crimson Neural Net', 'quantum', 'quantum', 'crimson_void', '⬡', { variant: 1, speed: 1.3, density: 1.3, trail: 0.74, glow: 1.3 }],
    ['vapor-grid-3d', 'Vaporwave Nodes', 'quantum', 'quantum', 'vaporwave', '⬡', { variant: 0, speed: 1.15, density: 1.2, trail: 0.78, glow: 1.25 }],
    ['sakura-stars', 'Sakura Starfield', 'quantum', 'quantum', 'sakura', '⬡', { variant: 2, speed: 0.85, density: 1.15, trail: 0.86, glow: 1.15 }],
    ['jade-circuit', 'Jade Quantum Core', 'quantum', 'quantum', 'emerald_gold', '⬡', { variant: 1, speed: 1.0, density: 1.2, trail: 0.80, glow: 1.2 }],
    ['kaleido-web', 'Kaleido Neural Web', 'quantum', 'quantum', 'aurora', '⬡', { variant: 0, speed: 1.1, density: 1.0, trail: 0.78, glow: 1.25, kaleidoscope: 4 }],

    // 7. PRISM & CRYSTAL (12)
    ['prism-crystal', 'Prism Crystal', 'prism', 'prism', 'prism', '◇', { variant: 0, speed: 1.0, density: 1.0, trail: 0.76, glow: 1.2 }],
    ['diamond-shatter', 'Diamond Shatter', 'prism', 'prism', 'arctic_ice', '◇', { variant: 1, speed: 1.2, density: 1.3, trail: 0.72, glow: 1.3 }],
    ['amethyst-monolith', 'Amethyst Monolith', 'prism', 'prism', 'nebula', '◇', { variant: 0, speed: 0.9, density: 1.15, trail: 0.82, glow: 1.2 }],
    ['ruby-caustics', 'Ruby Caustics', 'prism', 'prism', 'crimson_void', '◇', { variant: 2, speed: 1.25, density: 1.2, trail: 0.75, glow: 1.3 }],
    ['emerald-facets', 'Emerald Facets', 'prism', 'prism', 'emerald_gold', '◇', { variant: 1, speed: 0.95, density: 1.1, trail: 0.80, glow: 1.2 }],
    ['solar-shards', 'Solar Glass Shards', 'prism', 'prism', 'solar', '◇', { variant: 2, speed: 1.3, density: 1.25, trail: 0.74, glow: 1.35 }],
    ['rose-quartz', 'Rose Quartz Dream', 'prism', 'prism', 'sakura', '◇', { variant: 0, speed: 0.8, density: 1.1, trail: 0.86, glow: 1.15 }],
    ['chrome-prism', 'Silver Mirror Prism', 'prism', 'prism', 'noir', '◇', { variant: 1, speed: 1.0, density: 1.2, trail: 0.80, glow: 1.1 }],
    ['cyber-lasers', 'Cyber Laser Vault', 'prism', 'prism', 'abyss', '◇', { variant: 2, speed: 1.4, density: 1.3, trail: 0.68, glow: 1.35 }],
    ['vapor-crystal', 'Vaporwave Crystal', 'prism', 'prism', 'vaporwave', '◇', { variant: 0, speed: 1.1, density: 1.15, trail: 0.78, glow: 1.25 }],
    ['acid-shards', 'Acid Polyhedra', 'prism', 'prism', 'cyber_acid', '◇', { variant: 2, speed: 1.35, density: 1.3, trail: 0.70, glow: 1.3 }],
    ['kaleido-prism', 'Kaleido Diamond', 'prism', 'prism', 'aurora', '◇', { variant: 1, speed: 1.05, density: 1.0, trail: 0.78, glow: 1.25, kaleidoscope: 6 }],

    // 8. ECLIPSE & FIRE (12)
    ['solar-eclipse', 'Solar Eclipse', 'eclipse', 'eclipse', 'solar', '◉', { variant: 0, speed: 1.0, density: 1.0, trail: 0.78, glow: 1.25 }],
    ['blood-moon', 'Blood Moon Corona', 'eclipse', 'eclipse', 'crimson_void', '◉', { variant: 1, speed: 1.15, density: 1.2, trail: 0.80, glow: 1.35 }],
    ['void-singularity', 'Violet Singularity', 'eclipse', 'eclipse', 'nebula', '◉', { variant: 0, speed: 1.1, density: 1.25, trail: 0.82, glow: 1.25 }],
    ['blue-supergiant', 'Blue Supergiant', 'eclipse', 'eclipse', 'arctic_ice', '◉', { variant: 2, speed: 1.25, density: 1.3, trail: 0.76, glow: 1.3 }],
    ['rainbow-corona', 'Prismatic Corona', 'eclipse', 'eclipse', 'prism', '◉', { variant: 1, speed: 1.2, density: 1.2, trail: 0.76, glow: 1.3 }],
    ['obsidian-halo', 'Obsidian Halo', 'eclipse', 'eclipse', 'noir', '◉', { variant: 0, speed: 0.85, density: 1.1, trail: 0.84, glow: 1.1 }],
    ['emerald-sun', 'Emerald Black Sun', 'eclipse', 'eclipse', 'emerald_gold', '◉', { variant: 2, speed: 1.0, density: 1.2, trail: 0.80, glow: 1.25 }],
    ['neon-eclipse', 'Neon Cyber Eclipse', 'eclipse', 'eclipse', 'abyss', '◉', { variant: 1, speed: 1.3, density: 1.25, trail: 0.74, glow: 1.35 }],
    ['sakura-eclipse', 'Sakura Moon', 'eclipse', 'eclipse', 'sakura', '◉', { variant: 0, speed: 0.8, density: 1.1, trail: 0.86, glow: 1.15 }],
    ['vapor-sun', 'Outrun Eclipse', 'eclipse', 'eclipse', 'vaporwave', '◉', { variant: 2, speed: 1.15, density: 1.2, trail: 0.78, glow: 1.3 }],
    ['acid-corona', 'Radioactive Corona', 'eclipse', 'eclipse', 'cyber_acid', '◉', { variant: 1, speed: 1.4, density: 1.35, trail: 0.72, glow: 1.3 }],
    ['twin-eclipse', 'Mirrored Eclipse', 'eclipse', 'eclipse', 'aurora', '◉', { variant: 0, speed: 1.05, density: 1.15, trail: 0.80, glow: 1.25, mirror: true }],

    // 9. HYPERWARP & TUNNEL (12)
    ['hyperwarp-portal', 'Hyperwarp Portal', 'warp', 'tunnel', 'abyss', '◎', { variant: 0, speed: 1.15, density: 1.1, trail: 0.76, glow: 1.25 }],
    ['wormhole-vortex', 'Wormhole Vortex', 'warp', 'tunnel', 'nebula', '◎', { variant: 1, speed: 1.3, density: 1.2, trail: 0.80, glow: 1.25 }],
    ['cyber-corridor', 'Hex Cyber Tunnel', 'warp', 'tunnel', 'cyber_acid', '⬡', { variant: 2, speed: 1.35, density: 1.15, trail: 0.74, glow: 1.3 }],
    ['prism-wormhole', 'Prismatic Wormhole', 'warp', 'tunnel', 'prism', '◎', { variant: 0, speed: 1.25, density: 1.25, trail: 0.76, glow: 1.35 }],
    ['solar-warp', 'Solar Hyperdrive', 'warp', 'tunnel', 'solar', '◎', { variant: 1, speed: 1.4, density: 1.2, trail: 0.72, glow: 1.35 }],
    ['ice-slipstream', 'Arctic Slipstream', 'warp', 'tunnel', 'arctic_ice', '◎', { variant: 2, speed: 1.1, density: 1.1, trail: 0.82, glow: 1.2 }],
    ['vapor-tunnel', 'Vaporwave Tunnel', 'warp', 'tunnel', 'vaporwave', '◎', { variant: 2, speed: 1.2, density: 1.15, trail: 0.78, glow: 1.3 }],
    ['crimson-rift', 'Crimson Time Rift', 'warp', 'tunnel', 'crimson_void', '◎', { variant: 1, speed: 1.45, density: 1.3, trail: 0.74, glow: 1.35 }],
    ['monochrome-warp', 'Hyperspace Noir', 'warp', 'tunnel', 'noir', '◎', { variant: 0, speed: 1.2, density: 1.2, trail: 0.80, glow: 1.1 }],
    ['sakura-portal', 'Sakura Portal', 'warp', 'tunnel', 'sakura', '◎', { variant: 1, speed: 0.95, density: 1.1, trail: 0.84, glow: 1.15 }],
    ['jade-dimension', 'Jade Dimension Gate', 'warp', 'tunnel', 'emerald_gold', '⬡', { variant: 2, speed: 1.1, density: 1.15, trail: 0.80, glow: 1.2 }],
    ['kaleido-warp', 'Kaleido Hyperwarp', 'warp', 'tunnel', 'aurora', '◎', { variant: 0, speed: 1.25, density: 1.1, trail: 0.76, glow: 1.3, kaleidoscope: 4 }],

    // 10. SYNTHWAVE & ATTRACTORS (12)
    ['synthwave-horizon', 'Synthwave Horizon', 'synth', 'terrain', 'vaporwave', '▲', { variant: 0, speed: 1.0, density: 1.0, trail: 0.65, glow: 1.25 }],
    ['cyber-mountains', 'Cyber Audio Peaks', 'synth', 'terrain', 'abyss', '▲', { variant: 1, speed: 1.15, density: 1.15, trail: 0.68, glow: 1.25 }],
    ['solar-dunes', 'Solar Sound Dunes', 'synth', 'terrain', 'solar', '▲', { variant: 0, speed: 0.95, density: 1.0, trail: 0.70, glow: 1.3 }],
    ['arctic-ridges', 'Arctic Sound Ridges', 'synth', 'terrain', 'arctic_ice', '▲', { variant: 1, speed: 0.85, density: 1.1, trail: 0.72, glow: 1.15 }],
    ['acid-grid', 'Acid Grid Runner', 'synth', 'terrain', 'cyber_acid', '▲', { variant: 2, speed: 1.3, density: 1.2, trail: 0.65, glow: 1.3 }],
    ['crimson-canyon', 'Crimson Wave Canyon', 'synth', 'terrain', 'crimson_void', '▲', { variant: 0, speed: 1.2, density: 1.1, trail: 0.68, glow: 1.3 }],
    ['celestial-lissajous', 'Celestial Lissajous', 'synth', 'attractor', 'nebula', '∞', { variant: 0, speed: 1.0, density: 1.1, trail: 0.86, glow: 1.25 }],
    ['harmonic-ribbon', 'Harmonic Ribbon', 'synth', 'attractor', 'prism', '∞', { variant: 1, speed: 1.15, density: 1.2, trail: 0.84, glow: 1.3 }],
    ['golden-spirograph', 'Golden Spirograph', 'synth', 'attractor', 'emerald_gold', '∞', { variant: 2, speed: 0.9, density: 1.15, trail: 0.88, glow: 1.2 }],
    ['sakura-knots', 'Sakura Silk Knots', 'synth', 'attractor', 'sakura', '∞', { variant: 1, speed: 0.8, density: 1.1, trail: 0.90, glow: 1.15 }],
    ['silver-pendulum', 'Silver Pendulum', 'synth', 'attractor', 'noir', '∞', { variant: 0, speed: 0.85, density: 1.0, trail: 0.88, glow: 1.1 }],
    ['plasma-dream', 'Kaleido Plasma Dream', 'synth', 'plasma', 'aurora', '◉', { variant: 0, speed: 1.1, density: 1.15, trail: 0.80, glow: 1.3, kaleidoscope: 6 }],
  ];

  return specs.map(([id, name, category, engine, palette, icon, params]) => ({
    id,
    name,
    category,
    engine,
    palette,
    icon,
    params,
  }));
}

export const PRESETS = buildPresets();
