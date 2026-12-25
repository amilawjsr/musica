/**
 * MUSICA | Looks gallery
 * Hundreds of finished backgrounds from pre-rendered previews. The card under the
 * pointer comes alive; its shader is warmed up at the same time, so a tap is instant.
 */

import { h, icon } from './ui.js';
import { hoverLive } from './thumbs.js';
import { LOOKS, LOOK_CATEGORIES, SHEET, lookById, lookParts, rankLooks } from './looks.js';
import { defaultProject, isClassic } from './project.js';
import { readBrief, songTags } from './generator.js';
import { activeCue } from './renderer.js';

const PAGE = 48;
const BROWSE = [...LOOKS].sort((a, b) => a.order - b.order);
const PLACE = new Map(LOOKS.map((l, i) => [l.id, i]));

const lit = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    lit.unobserve(e.target);
    paint(e.target, e.target.dataset.look);
  }
}, { rootMargin: '500px' });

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
  const more = h('div.looks-more');
  const search = h('input.input', { type: 'search', placeholder: `Search ${LOOKS.length} looks: moon, neon, calm`, 'aria-label': 'Search looks', oninput: () => draw() });
  const tabs = h('div.chips', { role: 'group', 'aria-label': 'Kinds of look' });

  const card = (l) => {
    const media = h('span.look-media', { dataset: { look: l.id } }, h('i'));
    lit.observe(media);
    const pick = h('button.look-pick', { type: 'button', 'aria-label': l.name, onclick: () => app.actions.applyLook(l) }, media, h('span.look-name', null, l.name));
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
  const pager = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting) && !more.hidden) grow(); }, { rootMargin: '900px' });
  const grow = () => {
    const next = list.slice(shown, shown + PAGE);
    shown += next.length;
    grid.append(...next.map(card));
    more.hidden = shown >= list.length;
    mark();
    // Watching afresh always reports once, so a fast fling to the end cannot stall loading.
    pager.unobserve(more);
    pager.observe(more);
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
      more.hidden = true;
      grid.append(h('div.empty-note', null, icon(cat === 'fav' ? 'heart' : 'search'), h('p', null, cat === 'fav' && !search.value ? 'Tap the heart on a look to keep it here.' : 'No look matches. Try a mood, a colour or a thing: “calm”, “blue”, “planet”.')));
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
  const mark = () => {
    const id = currentLook(app.project, app.time)?.id || '';
    on = id;
    for (const c of grid.children) if (c.dataset.id) c.toggleAttribute('data-on', c.dataset.id === id);
  };
  const el = h('div.panel-body.gallery', null, h('div.gallery-head', null, search, tabs), grid, more);
  let songKey = null;
  el.show = (id) => {
    cat = id;
    search.value = '';
    draw();
    $scroll();
  };
  const $scroll = () => { const s = el.closest('.panel'); if (s) s.scrollTop = 0; };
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
    if ((currentLook(app.project, app.time)?.id || '') !== on) mark();
  };
  draw();
  el.sync();
  return el;
}
