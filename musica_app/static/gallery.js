/**
 * MUSICA | Looks gallery
 * Hundreds of finished backgrounds from pre-rendered previews. The card under the
 * pointer comes alive; its shader is warmed up at the same time, so a tap is instant.
 */

import { h, icon, onDrag } from './ui.js';
import { hoverLive } from './thumbs.js';
import { LOOKS, LOOK_CATEGORIES, SHEET, lookById, lookParts, rankLooks } from './looks.js';
import { defaultProject, isClassic } from './project.js';
import { readBrief, songTags } from './generator.js';
import { activeCue } from './renderer.js';

const PAGE = 48;
const BROWSE = [...LOOKS].sort((a, b) => a.order - b.order);
const PLACE = new Map(LOOKS.map((l, i) => [l.id, i]));

function paint(el, id) {
  const i = PLACE.get(id);
  const n = i % (SHEET.cols * SHEET.rows);
  const src = new URL(`./looks/${Math.floor(i / (SHEET.cols * SHEET.rows))}.webp`, import.meta.url).href;
  const x = ((n % SHEET.cols) / (SHEET.cols - 1)) * 100;
  const y = (Math.floor(n / SHEET.cols) / (SHEET.rows - 1)) * 100;
  Object.assign(el.firstChild.style, { backgroundImage: `url("${src}")`, backgroundSize: `${SHEET.cols * 100}% ${SHEET.rows * 100}%`, backgroundPosition: `${x}% ${y}%` });
}

const favourites = {
  get() {
    try { return JSON.parse(localStorage.getItem('musica_looks') || '[]').filter(lookById); } catch (_) { return []; }
  },
  toggle(id) {
    const list = this.get();
    const on = !list.includes(id);
    localStorage.setItem('musica_looks', JSON.stringify(on ? [id, ...list] : list.filter((x) => x !== id)));
    return on;
  },
};

/** The look a project currently shows, if its scene and colours still match one. */
export function currentLook(project, time) {
  const { scene, palette } = activeCue(project, time).to;
  if (isClassic(scene.id)) return null;
  return LOOKS.find((l) => l.scene === scene.id && l.palette === palette.id && l.values.every((v, i) => Math.abs(v - scene.values[i]) < 1e-6)) || null;
}

/** Looks matching a few plain words: direct hits first, then by mood. */
export function searchLooks(q) {
  const words = q.toLowerCase().match(/[a-z0-9']+/g) || [];
  if (!words.length) return BROWSE;
  const text = (l) => `${l.name} ${l.tags} ${l.category} ${l.scene}`.toLowerCase();
  const hits = BROWSE.filter((l) => words.every((w) => text(l).includes(w)));
  if (hits.length) return hits;
  const { tags, scenes, palettes } = readBrief(q);
  const want = Object.entries(tags).filter(([, v]) => v > 0);
  return BROWSE.map((l) => {
    const t = l.tags.split(' ');
    return [l, want.reduce((s, [k, v]) => s + (t.includes(k) ? v : 0), 0) + (scenes.includes(l.scene) ? 3 : 0) + (palettes.includes(l.palette) ? 2 : 0)];
  }).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([l]) => l);
}

export function looksPanel(app) {
  let cat = 'all';
  let list = [];
  let shown = 0;
  const grid = h('div.looks', { role: 'list' });
  const search = h('input.input', { type: 'search', placeholder: `Search ${LOOKS.length} visuals`, 'aria-label': 'Search visuals', oninput: () => draw() });
  const tabs = h('div.chips', { role: 'group', 'aria-label': 'Kinds of visual' });

  const card = (l) => {
    const media = h('span.look-media', { dataset: { look: l.id } }, h('i'));
    paint(media, l.id);
    const pick = h('button.look-pick', { type: 'button', 'aria-label': l.name, onclick: () => { app.actions.applyLook(l); el.browse(false); } }, media, h('span.look-name', null, l.name));
    const fav = favourites.get().includes(l.id);
    const heart = h('button.look-fav', {
      type: 'button', 'aria-label': `Favourite ${l.name}`, 'aria-pressed': String(fav),
      onclick: () => {
        const on = favourites.toggle(l.id);
        heart.setAttribute('aria-pressed', String(on));
        drawTabs();
        if (cat === 'fav' && !on) draw();
      },
    }, icon('heart'));
    const warm = () => app.warm(l.scene);
    pick.addEventListener('pointerenter', warm);
    pick.addEventListener('pointerdown', warm);
    pick.addEventListener('focus', warm);
    hoverLive(pick, media, () => ({ ...defaultProject(), ...lookParts(l), layers: [], format: 'facebook_portrait' }));
    return h('div.look', { role: 'listitem', dataset: { id: l.id } }, pick, heart);
  };
  const grow = () => {
    const next = list.slice(shown, shown + PAGE);
    shown += next.length;
    grid.append(...next.map(card));
    mark();
  };
  /* On a phone the looks are a strip under the picture; elsewhere a scrolling grid. */
  const panel = document.getElementById('panel');
  const isStrip = () => getComputedStyle(grid).display === 'flex';
  /** Add the next looks well before the end is reached, so scrolling never stops short. */
  const near = () => {
    if (!grid.isConnected || shown >= list.length) return;
    const left = isStrip() ? grid.scrollWidth - grid.scrollLeft - grid.clientWidth : panel.scrollHeight - panel.scrollTop - panel.clientHeight;
    if (left < 1600) grow();
  };
  grid.addEventListener('scroll', near, { passive: true });
  panel.addEventListener('scroll', near, { passive: true });
  const centre = (smooth) => {
    const c = grid.querySelector('[data-on]');
    if (c && isStrip()) grid.scrollTo({ left: c.offsetLeft - (grid.clientWidth - c.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' });
  };

  const pool = () => {
    if (search.value.trim()) return searchLooks(search.value);
    if (cat === 'song') return rankLooks(app.profile, songTags(app.profile)).slice(0, 96);
    if (cat === 'fav') return favourites.get().map(lookById);
    return cat === 'all' ? BROWSE : BROWSE.filter((l) => l.category === cat);
  };
  const draw = () => {
    list = pool();
    shown = 0;
    grid.replaceChildren();
    if (list.length) grow();
    else {
      grid.append(h('div.empty-note', null, icon(cat === 'fav' ? 'heart' : 'search'), h('p', null, cat === 'fav' && !search.value ? 'Tap the heart on a visual to keep it here.' : 'No visual matches. Try a mood, a colour or a thing: “calm”, “blue”, “planet”.')));
    }
    for (const t of tabs.children) t.setAttribute('aria-pressed', String(t.dataset.id === cat && !search.value.trim()));
  };
  const drawTabs = () => {
    const defs = [...(app.profile ? [['song', 'For your song']] : []), ['all', 'All'], ...LOOK_CATEGORIES, ...(favourites.get().length || cat === 'fav' ? [['fav', 'Favourites']] : [])];
    tabs.replaceChildren(...defs.map(([id, name]) => h('button.chip', {
      type: 'button', dataset: { id }, 'aria-pressed': String(id === cat && !search.value.trim()), onclick: () => el.show(id),
    }, name)));
  };
  let on = '';
  let title = '';
  const mark = () => {
    const look = currentLook(app.project, app.time);
    const id = look?.id || '';
    on = id;
    title = look?.name || 'Your own visual';
    if (!document.body.classList.contains('browse')) name.textContent = title;
    for (const c of grid.children) if (c.dataset.id) c.toggleAttribute('data-on', c.dataset.id === id);
  };
  const name = h('b');
  const dice = () => h('button.dice', { type: 'button', 'aria-label': 'Surprise me', 'data-tip': 'Surprise me (G)', onclick: () => { app.actions.surprise(); el.browse(false); } }, icon('create'));
  const bar = h('div.strip-bar', null, h('i.grip-line'), name, dice(), h('button.strip-all', { type: 'button', onclick: () => el.browse(true) }, 'See all', icon('chevron')), h('button.strip-close', { type: 'button', 'aria-label': 'Close', onclick: () => el.browse(false) }, icon('clear')));
  const el = h('div.panel-body.gallery', null, bar, h('div.gallery-head', null, h('div.search-row', null, search, dice()), tabs), grid);
  onDrag(bar, (up) => el.browse(up));
  let scrolled = 0;
  /** Phone only: open every look full screen, or go back to the picture. */
  el.browse = (open, fromHistory = false) => {
    const cls = document.body.classList;
    if (open === cls.contains('browse') || (open && !isStrip())) return;
    if (!open) scrolled = panel.scrollTop;
    cls.toggle('browse', open);
    name.textContent = open ? 'Pick a visual' : title;
    if (open) {
      history.pushState({ looks: true }, '');
      panel.scrollTop = scrolled;
      near();
    } else {
      search.blur();
      panel.scrollTop = 0;
      if (!fromHistory && history.state?.looks) history.back();
      centre(false);
    }
  };
  // The phone's back button closes the looks instead of leaving the app.
  addEventListener('popstate', () => el.browse(false, true));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') el.browse(false); });
  el.reveal = () => {
    near();
    centre(false);
  };
  /** The look before or after the current one, in the order on screen. */
  el.step = (d) => {
    const from = list.length ? list : BROWSE;
    const i = from.findIndex((l) => l.id === on);
    return from[i < 0 ? 0 : (i + d + from.length) % from.length];
  };
  let songKey = null;
  el.show = (id) => {
    cat = id;
    search.value = '';
    draw();
    $scroll();
  };
  const $scroll = () => {
    panel.scrollTop = 0;
    grid.scrollLeft = 0;
    scrolled = 0;
  };
  /** A random look from what is on screen, never the current one. */
  el.random = () => {
    const from = (list.length > 1 ? list : BROWSE).filter((l) => l.id !== on);
    return from[Math.floor(Math.random() * from.length)];
  };
  el.sync = () => {
    const key = app.profile ? `${app.profile.bpm}${app.profile.arousal}${app.profile.duration}` : '';
    if (key !== songKey) {
      songKey = key;
      if (!key && cat === 'song') el.show('all');
      drawTabs();
      if (cat === 'song') draw();
    }
    if ((currentLook(app.project, app.time)?.id || '') !== on) {
      mark();
      const i = list.findIndex((l) => l.id === on);
      while (i >= shown) grow();
      centre(true);
    }
  };
  draw();
  el.sync();
  return el;
}
