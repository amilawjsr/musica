/**
 * MUSICA 4.1 | Bespoke Architectural Geometric SVG Icon Set
 * Unified 24x24 grid, 1.6px precision strokes, zero emojis or generic glyphs.
 */

const wrap = (body, cls = 'm-icon') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const STUDIO_ICONS = {
  // Core Actions
  upload: wrap('<path d="M12 16V4"/><path d="M7.5 8.5L12 4l4.5 4.5"/><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>'),
  demo: wrap('<circle cx="12" cy="12" r="8.5"/><polygon points="10.2,8.8 15.8,12 10.2,15.2" fill="currentColor" stroke="none"/>'),
  shuffle: wrap('<path d="M4 7h4.5l7 10H20"/><path d="M4 17h4.5l2.2-3.2"/><path d="M14.2 8.8L15.5 7H20"/><path d="M17.5 4.5L20 7l-2.5 2.5"/><path d="M17.5 14.5L20 17l-2.5 2.5"/>'),
  layout: wrap('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M14 17h6M17 14v6"/>'),
  fullscreen: wrap('<path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>'),
  exitFullscreen: wrap('<path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/>'),
  export: wrap('<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M4 19h16"/>'),
  play: wrap('<polygon points="7.5,5.5 18.5,12 7.5,18.5" fill="currentColor" stroke="none"/>'),
  pause: wrap('<rect x="6.5" y="5.5" width="3.5" height="13" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5.5" width="3.5" height="13" rx="1" fill="currentColor" stroke="none"/>'),
  volume: wrap('<path d="M4.5 9.5h3.5l4.5-3.8v12.6L8 14.5H4.5z"/><path d="M16 9.2a4.2 4.2 0 0 1 0 5.6"/><path d="M18.6 6.8a7.4 7.4 0 0 1 0 10.4"/>'),
  sun: wrap('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>'),
  moon: wrap('<path d="M19.5 14.5A7.8 7.8 0 0 1 9.5 4.5a7.8 7.8 0 1 0 10 10z"/>'),
  star: wrap('<polygon points="12,3.2 14.6,8.6 20.5,9.4 16.2,13.6 17.2,19.5 12,16.7 6.8,19.5 7.8,13.6 3.5,9.4 9.4,8.6"/>'),
  fork: wrap('<circle cx="6.5" cy="5.5" r="2.2"/><circle cx="17.5" cy="5.5" r="2.2"/><circle cx="12" cy="18.5" r="2.2"/><path d="M6.5 7.7v2.3a3 3 0 0 0 3 3h5a3 3 0 0 0 3-3V7.7"/><path d="M12 13v3.3"/>'),
  coffee: wrap('<path d="M5 8.5h11v6.2a4.3 4.3 0 0 1-4.3 4.3H9.3A4.3 4.3 0 0 1 5 14.7V8.5z"/><path d="M16 10h2a2.2 2.2 0 0 1 0 4.4h-2"/><path d="M8.5 5.2c0-1 .8-1.4.8-2.2"/><path d="M12.5 5.2c0-1 .8-1.4.8-2.2"/>'),
  automap: wrap('<circle cx="5.5" cy="6.5" r="2"/><circle cx="5.5" cy="17.5" r="2"/><circle cx="18.5" cy="12" r="2.2"/><path d="M7.5 6.5c4.5 0 4.5 5.5 8.8 5.5"/><path d="M7.5 17.5c4.5 0 4.5-5.5 8.8-5.5"/>'),
  surprise: wrap('<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>'),
  compile: wrap('<polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>'),
  plus: wrap('<path d="M12 5v14M5 12h14"/>'),
  clear: wrap('<path d="M6 6l12 12M18 6L6 18"/>'),
  search: wrap('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L20 20"/>'),
  folder: wrap('<path d="M3.5 6.5h6l2 2.2h9v9.8a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V6.5z"/>'),
  undo: wrap('<path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2"/>'),
  redo: wrap('<path d="M15 7l4.5 4.5L15 16"/><path d="M19 11.5h-9a5 5 0 0 0 0 10h2"/>'),
  patch: wrap('<circle cx="6" cy="7" r="2.2"/><circle cx="18" cy="17" r="2.2"/><path d="M8.2 7h2.8a3 3 0 0 1 3 3v4a3 3 0 0 0 3 3h-1.2"/>'),
  stage: wrap('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M8.5 14.5V9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/>'),
  mic: wrap('<rect x="9" y="3.5" width="6" height="10" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5v3.5M9 21h6"/>'),
  share: wrap('<circle cx="17.5" cy="5.5" r="2.2"/><circle cx="6.5" cy="12" r="2.2"/><circle cx="17.5" cy="18.5" r="2.2"/><path d="M8.5 10.9l7-4.3M8.5 13.1l7 4.3"/>'),
  drop: wrap('<path d="M12 3v12"/><path d="M7.5 10.5L12 15l4.5-4.5"/><circle cx="12" cy="19.5" r="1.5" fill="currentColor" stroke="none"/>'),

  // 10 Musical & Audio-Engineering Dimensions
  beat: wrap('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5" stroke-dasharray="3 3"/><path d="M12 2.5v2M12 19.5v2"/>'),
  pitch: wrap('<path d="M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"/><path d="M9 17.5V5.5l10-2v11.5"/><circle cx="16.5" cy="15" r="2.5"/>'),
  mid: wrap('<path d="M3 12c2-5.5 4-5.5 6 0s4 5.5 6 0 4-5.5 6 0"/>'),
  bass: wrap('<path d="M4 16c2.5-7 5.5-7 8 0s5.5 7 8 0"/><path d="M4 8.5h16" stroke-opacity="0.35"/>'),
  energy: wrap('<path d="M4 12h3l2.2-6 3.6 12 2.4-6H20"/>'),
  subBass: wrap('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>'),
  transient: wrap('<path d="M3.5 16.5h4L11 4.5l3 14.5 2.5-5.5h4"/>'),
  high: wrap('<path d="M5 17L9 7l3 6 3-8 4 12"/>'),
  centroid: wrap('<polygon points="12,3.5 19.5,12 12,20.5 4.5,12"/><circle cx="12" cy="12" r="2.2"/>'),
  spread: wrap('<polygon points="12,3.5 19.2,7.8 19.2,16.2 12,20.5 4.8,16.2 4.8,7.8"/><path d="M12 3.5v17M4.8 7.8l14.4 8.4M19.2 7.8L4.8 16.2" stroke-opacity="0.4"/>'),

  // 14 Modular Visual Elements
  radial_ring: wrap('<circle cx="12" cy="12" r="4.5"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>'),
  bars: wrap('<path d="M5 19v-7M9.5 19V6M14.5 19v-10M19 19v-5"/>'),
  waveform: wrap('<path d="M3 12h2.5l2-5.5 3 11 3-13 2.8 9.5L18.5 12H21"/>'),
  orb: wrap('<circle cx="12" cy="12" r="7.5"/><path d="M7.5 12a4.5 4.5 0 0 1 4.5-4.5"/>'),
  particles: wrap('<circle cx="6.5" cy="7.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="16.5" cy="6.5" r="1.8" fill="currentColor" stroke="none"/><circle cx="12" cy="12.5" r="2.2"/><circle cx="6" cy="16.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="18" cy="16.5" r="1.6" fill="currentColor" stroke="none"/>'),
  vinyl_disc: wrap('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none"/><path d="M7.2 7.2a6.8 6.8 0 0 1 9.6 0" stroke-opacity="0.45"/>'),
  fluid_aura: wrap('<path d="M12 4.5c4.5 0 7.5 3.1 7.5 7.2 0 4.4-3.4 7.8-7.5 7.8s-7.5-3-7.5-7.2c0-4.6 3.1-7.8 7.5-7.8z"/><path d="M12 8c2.4 0 4 1.7 4 4s-1.8 4-4 4-4-1.6-4-4 1.7-4 4-4z" stroke-opacity="0.5"/>'),
  neural_mesh: wrap('<circle cx="6" cy="7" r="1.7"/><circle cx="18" cy="7" r="1.7"/><circle cx="12" cy="12" r="2"/><circle cx="6" cy="17" r="1.7"/><circle cx="18" cy="17" r="1.7"/><path d="M7.5 8.1L10.3 10.6M16.5 8.1L13.7 10.6M7.5 15.9L10.3 13.4M16.5 15.9L13.7 13.4"/>'),
  prism_halo: wrap('<polygon points="12,3.5 20,17.5 4,17.5"/><circle cx="12" cy="13" r="2.3"/>'),
  shockwave_ring: wrap('<circle cx="12" cy="12" r="8.5" stroke-opacity="0.45"/><circle cx="12" cy="12" r="5.2"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>'),
  kinetic_text: wrap('<path d="M5 6h14M12 6v12M8.5 18h7"/>'),
  chrome_ribbon: wrap('<path d="M3.5 15c3-8 6-8 8.5 0s5.5 8 8.5 0"/><path d="M3.5 10c3-5.5 6-5.5 8.5 0s5.5 5.5 8.5 0" stroke-opacity="0.48"/>'),
  orbital_constellation: wrap('<ellipse cx="12" cy="12" rx="8.8" ry="4" transform="rotate(-24 12 12)"/><ellipse cx="12" cy="12" rx="8.8" ry="4" transform="rotate(24 12 12)" stroke-opacity="0.45"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="18.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="5.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/>'),
  title_card: wrap('<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M7 10.5h10M7 14h6"/>'),
  progress_bar: wrap('<rect x="3.5" y="10" width="17" height="4" rx="2"/><rect x="3.5" y="10" width="9.5" height="4" rx="2" fill="currentColor" stroke="none"/>'),
  custom_text: wrap('<path d="M6 18L10.8 6h2.4L18 18"/><path d="M7.8 14h8.4"/>'),
};

export function iconSvg(name, cls = 'm-icon') {
  const svg = STUDIO_ICONS[name] || STUDIO_ICONS.surprise;
  return cls === 'm-icon' ? svg : svg.replace('class="m-icon"', `class="${cls}"`);
}
