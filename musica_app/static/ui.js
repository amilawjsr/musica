/**
 * MUSICA | Interface kit
 * Small DOM helpers and controls. Text always goes through textContent, so song
 * names and imported designs can never inject markup.
 */

import { iconSvg } from './icons.js';

/** h('div.card', { onclick }, 'text', child) */
export function h(spec, props = null, ...children) {
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') {
      for (const [n, x] of Object.entries(v)) {
        if (n.startsWith('--')) el.style.setProperty(n, x);
        else el.style[n] = x;
      }
    }
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'class') el.classList.add(...String(v).split(' ').filter(Boolean));
    else if (k in el && !k.startsWith('aria') && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(3)) if (c !== null && c !== undefined && c !== false) el.append(c);
}

/** Icon markup is a static, trusted set. */
export function icon(name) {
  const t = document.createElement('template');
  t.innerHTML = iconSvg(name);
  return t.content.firstChild;
}

export const button = (label, props = {}, iconName = null) => {
  const { kind = 'soft', ...rest } = props;
  return h(`button.btn.btn-${kind}`, { type: 'button', ...rest }, iconName && icon(iconName), label && h('span', null, label));
};

export const iconButton = (iconName, label, onclick, props = {}) => h('button.icon-btn', { type: 'button', 'aria-label': label, 'data-tip': label, onclick, ...props }, icon(iconName));

/**
 * Slider with a value readout. Double-click the label to reset.
 * `el.sync()` re-reads the value; it is skipped while the control is held.
 */
export function slider({ label, get, set, min = 0, max = 1, step = 0.01, reset = null, format = (v) => Math.round(v * 100), accent = null }) {
  const out = h('output');
  const input = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), 'aria-label': label });
  const show = (v) => {
    input.style.setProperty('--fill', `${((v - min) / (max - min)) * 100}%`);
    out.textContent = format(v);
    input.setAttribute('aria-valuetext', String(format(v)));
  };
  input.addEventListener('input', () => {
    const v = Number(input.value);
    show(v);
    set(v);
  });
  const name = h('span.slider-label', reset === null ? null : {
    title: 'Double-click to reset', ondblclick: () => { set(reset); el.sync(); },
  }, label);
  const el = h('label.slider', { dataset: accent ? { accent } : {} }, h('span.slider-head', null, name, out), input);
  el.sync = () => {
    if (input.matches(':active')) return;
    const v = get();
    input.value = String(v);
    show(v);
  };
  el.sync();
  return el;
}

/** One-of-many buttons. options: [id, label, icon?] */
export function segmented(options, get, set, { label = '', wrap = false } = {}) {
  const el = h(`div.segmented${wrap ? '.wrap' : ''}`, { role: 'radiogroup', 'aria-label': label });
  const buttons = options.map(([id, name, ic]) => {
    const b = h('button', { type: 'button', role: 'radio', onclick: () => { set(id); el.sync(); } }, ic && icon(ic), name && h('span', null, name));
    if (!name) b.setAttribute('aria-label', id);
    b.dataset.id = id;
    el.append(b);
    return b;
  });
  el.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const i = buttons.findIndex((b) => b.dataset.id === String(get()));
    const n = buttons[(i + d + buttons.length) % buttons.length];
    n.click();
    n.focus();
  });
  el.sync = () => {
    const v = String(get());
    for (const b of buttons) {
      const on = b.dataset.id === v;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    if (!buttons.some((b) => b.tabIndex === 0)) buttons[0].tabIndex = 0;
  };
  el.sync();
  return el;
}

export function toggle(label, get, set, hint = '') {
  const input = h('input', { type: 'checkbox', role: 'switch', onchange: () => set(input.checked) });
  const el = h('label.toggle', null, h('span', null, label, hint && h('small', null, hint)), input, h('i'));
  el.sync = () => { input.checked = Boolean(get()); };
  el.sync();
  return el;
}

export function select(options, get, set, label = '') {
  const el = h('select.select', { 'aria-label': label, onchange: () => set(el.value) }, options.map(([v, n]) => h('option', { value: v }, n)));
  el.sync = () => { el.value = get(); };
  el.sync();
  return el;
}

export const section = (title, actions, ...body) => h('section.section', null, h('header', null, h('h3', null, title), actions), ...body);

/* ------------------------------------------------------------------ overlays */

let toastTimer = 0;
export function toast(message, { action = null, onAction = null, ms = 3200 } = {}) {
  const el = document.getElementById('toast');
  el.replaceChildren(h('span', null, message));
  if (action) el.append(h('button', { type: 'button', onclick: () => { el.classList.remove('show'); onAction(); } }, action));
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

let openPop = null;
export function closePopover() {
  openPop?.close();
}

/** Anchored popover; becomes a bottom sheet on small screens via CSS. */
export function popover(anchor, content, { align = 'start', className = '' } = {}) {
  closePopover();
  const el = h('div.popover', { class: className || null, role: 'dialog' }, content);
  document.body.append(el);
  const r = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: anchor.x, right: anchor.x, top: anchor.y, bottom: anchor.y, width: 0 };
  if (innerWidth > 760) {
    const w = el.offsetWidth;
    const hgt = el.offsetHeight;
    const x = align === 'end' ? r.right - w : align === 'center' ? r.left + r.width / 2 - w / 2 : r.left;
    let y = r.bottom + 8;
    if (y + hgt > innerHeight - 8) y = Math.max(8, r.top - hgt - 8);
    el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, x))}px`;
    el.style.top = `${y}px`;
  }
  const back = document.activeElement;
  const away = (e) => { if (!el.contains(e.target) && !(anchor.contains?.(e.target))) close(); };
  const esc = (e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    close();
    back?.focus?.();
  };
  function close() {
    el.remove();
    document.removeEventListener('pointerdown', away, true);
    document.removeEventListener('keydown', esc, true);
    if (openPop?.el === el) openPop = null;
  }
  document.addEventListener('pointerdown', away, true);
  document.addEventListener('keydown', esc, true);
  openPop = { el, close };
  return { el, close };
}

/** Menu popover. items: { icon, label, hint, onclick, danger } | null for a divider */
export function menu(anchor, items, opts) {
  const list = h('div.menu', { role: 'menu' });
  const p = popover(anchor, list, opts);
  for (const it of items) {
    if (!it) list.append(h('hr'));
    else {
      list.append(h('button', {
        type: 'button', role: 'menuitem', class: it.danger ? 'danger' : null, disabled: Boolean(it.disabled), onclick: () => { p.close(); it.onclick(); },
      }, it.icon && icon(it.icon), h('span', null, it.label), it.hint && h('kbd', null, it.hint)));
    }
  }
  list.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const b = [...list.querySelectorAll('button:not(:disabled)')];
    b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus();
  });
  list.querySelector('button')?.focus({ preventScroll: true });
  return p;
}

export function dialog(title, content, { className = '', onClose = null } = {}) {
  const el = h('dialog.dialog', { class: className || null, 'aria-label': title },
    h('header', null, h('h2', null, title), iconButton('clear', 'Close', () => el.close())),
    h('div.dialog-body', null, content));
  el.addEventListener('close', () => {
    el.remove();
    onClose?.();
  });
  el.addEventListener('pointerdown', (e) => { if (e.target === el) el.close(); });
  document.body.append(el);
  el.showModal();
  return el;
}

export function confirmDialog(title, message, action) {
  return new Promise((resolve) => {
    let ok = false;
    const d = dialog(title, h('div', null, h('p.muted', null, message), h('div.dialog-actions', null,
      button('Cancel', { onclick: () => d.close() }), button(action, { kind: 'primary', onclick: () => { ok = true; d.close(); } }))), { className: 'small', onClose: () => resolve(ok) });
  });
}

export const time = (t) => {
  const s = Math.max(0, t || 0);
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

export const bytes = (n) => (n > 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n > 1e6 ? `${(n / 1e6).toFixed(n > 1e7 ? 0 : 1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

/** Report a deliberate vertical flick on a handle: true for up, false for down. */
export function onDrag(el, fn) {
  let y = null;
  let moved = -1e9;
  // A drag that ends on a button is not also a click.
  el.addEventListener('click', (e) => { if (performance.now() - moved < 300) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  el.addEventListener('pointerdown', (e) => { y = e.clientY; });
  addEventListener('pointerup', (e) => {
    if (y === null) return;
    const d = e.clientY - y;
    y = null;
    if (Math.abs(d) <= 24) return;
    moved = performance.now();
    fn(d < 0);
  });
  addEventListener('pointercancel', () => { y = null; });
}
