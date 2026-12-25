/**
 * MUSICA | Export dialog
 * Choose where the video is going, see what it will be, render every frame shape in
 * one pass, then save, share or copy a caption.
 */

import { button, bytes, dialog, h, icon, segmented, select, slider, time, toast, toggle } from './ui.js';
import { FORMATS, clone, formatById, setFormat } from './project.js';
import { QUALITIES, RESOLUTIONS, capabilities, downloadBlob, estimateSize, exportOne, frameSize, safeName, saveToFolder } from './exporter.js';
import { pauseThumbs, thumb } from './thumbs.js';

const PRESETS = [
  { id: 'social', name: 'Social post', hint: '1080p, 30 fps', set: { format: 'mp4', short: 1080, fps: 30, quality: 'high' } },
  { id: 'smooth', name: 'Smooth', hint: '1080p, 60 fps', set: { format: 'mp4', short: 1080, fps: 60, quality: 'high' } },
  { id: 'master', name: 'Master', hint: '4K, 30 fps', set: { format: 'mp4', short: 2160, fps: 30, quality: 'max' } },
  { id: 'loop', name: 'GIF loop', hint: 'Silent, up to 15 s', set: { format: 'gif', short: 720, fps: 30, quality: 'high' } },
  { id: 'cover', name: 'Still', hint: 'PNG at playhead', set: { format: 'png', short: 2160, fps: 30, quality: 'high' } },
];

const saved = { preset: 'social', format: 'mp4', short: 1080, fps: 30, quality: 'high', fadeIn: 0, fadeOut: 1, toFolder: false };

export function caption(app) {
  const m = app.meta();
  const genre = app.profile ? app.profile.character.toLowerCase().split(/[ ,-]+/)[0] : '';
  const tags = ['#newmusic', '#musicvisualizer', '#visualizer', genre && `#${genre}`, m.artist && `#${m.artist.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()}`].filter((t) => t && t.length > 1);
  return `${m.title || 'New music'}${m.artist ? ` by ${m.artist}` : ''}\n\nMade with MUSICA\n${[...new Set(tags)].join(' ')}`;
}

export function openExport(app) {
  const s = saved;
  const dur = app.engine.track ? app.engine.duration : 0;
  let range = app.clip ? 'clip' : 'full';
  const targets = new Set([app.project.format]);
  let caps = null;
  let controller = null;
  let folder = localStorage.getItem('musica_export_dir') || '';
  let closed = false;
  const urls = [];

  const body = h('div.export');
  const d = dialog('Export', body, {
    className: 'export-dialog', onClose: () => {
      closed = true;
      controller?.abort();
      urls.forEach((u) => URL.revokeObjectURL(u));
    },
  });

  const span = () => {
    if (range === 'clip' && app.clip) return [app.clip.start, app.clip.end];
    if (!dur) return [0, 10];
    return [0, dur];
  };
  const isStill = () => s.format === 'png';
  const secs = () => {
    const [a, b] = span();
    return s.format === 'gif' ? Math.min(15, b - a) : b - a;
  };

  const setup = () => {
    const formats = caps.formats.filter((f) => !f.desktop || f.ok);
    if (!formats.find((f) => f.id === s.format)?.ok) s.format = formats.find((f) => f.ok).id;
    const summary = h('p.export-summary');
    const go = button('', { kind: 'primary', class: 'wide big', onclick: run }, 'export');
    const refresh = () => {
      const size = [...targets].reduce((n, t) => n + estimateSize({ ...s, seconds: secs(), target: t }), 0);
      const one = frameSize([...targets][0], s.format === 'gif' ? 360 : s.short);
      const what = isStill() ? 'Still image' : `${secs().toFixed(secs() < 60 ? 1 : 0)} s`;
      summary.textContent = `${what} · ${targets.size > 1 ? `${targets.size} files` : `${one.width} × ${one.height}`} · about ${bytes(size)}`;
      go.lastChild.textContent = targets.size > 1 ? `Export ${targets.size} versions` : isStill() ? 'Export image' : 'Export video';
      presetEls.forEach((b) => b.setAttribute('aria-pressed', String(PRESETS.find((p) => p.id === b.dataset.id && Object.entries(p.set).every(([k, v]) => s[k] === v)) !== undefined)));
      video.hidden = isStill() || s.format === 'gif';
      res.hidden = s.format === 'gif';
      when.hidden = isStill();
      syncs.forEach((c) => c.sync());
      cards.forEach((c) => c.setAttribute('aria-pressed', String(targets.has(c.dataset.id))));
      stillNote.hidden = !isStill();
    };
    const syncs = [];
    const keep = (c) => {
      syncs.push(c);
      return c;
    };
    const presetEls = PRESETS.filter((p) => formats.find((f) => f.id === p.set.format)?.ok).map((p) => h('button.preset', { type: 'button', dataset: { id: p.id }, onclick: () => { Object.assign(s, p.set); refresh(); } }, h('b', null, p.name), h('small', null, p.hint)));
    const cards = FORMATS.map((f) => {
      const project = () => {
        const p = clone({ ...app.project, assets: {} });
        p.assets = app.project.assets;
        setFormat(p, f.id);
        return p;
      };
      return h('button.frame-card', { type: 'button', dataset: { id: f.id }, onclick: () => {
        if (targets.has(f.id) && targets.size > 1) targets.delete(f.id);
        else targets.add(f.id);
        refresh();
      } }, h('span.frame-media', null, h(f.w > f.h ? 'span.wide' : 'span', { style: { aspectRatio: `${f.w} / ${f.h}` } }, thumb(project, app.meta))), h('b', null, f.name), h('small', null, f.ratio), h('i.tick', null, icon('check')));
    });
    const res = h('div.field', null, h('span.field-label', null, 'Resolution'), keep(segmented(RESOLUTIONS.map((r) => [r.id, r.name]), () => s.short, (v) => { s.short = Number(v); refresh(); }, { label: 'Resolution' })));
    const video = h('div.export-grid', null,
      h('div.field', null, h('span.field-label', null, 'Frame rate'), keep(segmented([[24, '24'], [30, '30'], [60, '60']], () => s.fps, (v) => { s.fps = Number(v); refresh(); }, { label: 'Frame rate' }))),
      h('div.field', null, h('span.field-label', null, 'Quality'), keep(segmented(Object.entries(QUALITIES).map(([id, q]) => [id, q.name]), () => s.quality, (v) => { s.quality = v; refresh(); }, { label: 'Quality' }))));
    const drops = app.profile?.drops || {};
    const when = h('div.field', null, h('span.field-label', null, 'Length'),
      dur ? h('div.chips', null,
        h('button', { type: 'button', role: 'radio', dataset: { r: 'full' }, onclick: () => pick('full') }, `Full song ${time(dur)}`),
        app.clip ? h('button', { type: 'button', role: 'radio', dataset: { r: 'clip' }, onclick: () => pick('clip') }, `Selected ${(app.clip.end - app.clip.start).toFixed(1)} s`) : null,
        [15, 30, 60].filter((n) => drops[n] !== undefined && n < dur).map((n) => h('button', { type: 'button', role: 'radio', dataset: { r: String(n) }, onclick: () => {
          app.setClip(drops[n].start ?? drops[n], Math.min(dur, (drops[n].start ?? drops[n]) + n));
          range = 'clip';
          draw();
        } }, `Best ${n} s`))) : h('p.muted', null, 'No song loaded, so this will be a silent 10 second loop.'),
      dur ? h('div.export-grid', null, keep(slider({ label: 'Fade in', get: () => s.fadeIn, set: (v) => { s.fadeIn = v; }, max: 5, step: 0.5, format: (v) => (v ? `${v} s` : 'Off') })), keep(slider({ label: 'Fade out', get: () => s.fadeOut, set: (v) => { s.fadeOut = v; }, max: 5, step: 0.5, format: (v) => (v ? `${v} s` : 'Off') }))) : null);
    const pick = (r) => {
      range = r;
      when.querySelectorAll('[data-r]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.r === r)));
      refresh();
    };
    const stillNote = h('p.muted', { hidden: true }, `Uses the frame at ${time(app.time)}. Move the playhead to choose another.`);
    const server = app.server ? h('div.folder', null, toggle('Save straight to a folder', () => s.toFolder, (v) => { s.toFolder = v; pathRow.hidden = !v; }),
      ) : null;
    const pathRow = h('div.row-btns', { hidden: !s.toFolder }, h('code', null, folder || app.server?.defaultExportDir || ''), button('Change', { onclick: async () => {
      const r = await fetch('/api/pick-folder', { method: 'POST' }).then((x) => x.json()).catch(() => null);
      if (r?.folder) {
        folder = r.folder;
        localStorage.setItem('musica_export_dir', folder);
        pathRow.firstChild.textContent = folder;
      }
    } }, 'folder'));
    server?.append(pathRow);
    const notes = [];
    if (caps.realtime && !isStill()) notes.push('This browser records in real time. For faster-than-playback exports use a current Chrome, Edge or Safari.');
    body.replaceChildren(
      h('div.presets', null, presetEls),
      h('div.field', null, h('span.field-label', null, 'Frames', h('small', null, 'Pick as many as you need. Layouts adapt to each.')), h('div.frames', null, cards)),
      when,
      h('div.export-grid', null, h('div.field', null, h('span.field-label', null, 'File type'), keep(select(formats.map((f) => [f.id, `${f.name} · ${f.hint}`]), () => s.format, (v) => { s.format = v; refresh(); }, 'File type'))), res),
      video, stillNote, server,
      notes.map((n) => h('p.note', null, icon('info'), n)),
      h('footer.export-foot', null, summary, go));
    formats.filter((f) => !f.ok).forEach((f) => { body.querySelector(`option[value=${f.id}]`).disabled = true; });
    pick(range);
  };
  const draw = () => setup();

  async function run() {
    if (app.engine.track && !app.engine.track.analysis) {
      toast('Still listening to your song. Try again in a moment.');
      return;
    }
    const [start, end] = span();
    const list = [...targets];
    controller = new AbortController();
    app.engine.pause();
    app.setExporting(true);
    pauseThumbs(true);
    let lock = null;
    try { lock = await navigator.wakeLock?.request('screen'); } catch (_) { /* optional */ }

    const preview = h('canvas', { width: 2, height: 2 });
    const bar = h('i');
    const pctEl = h('b.pct', null, '0%');
    const stage = h('span', null, 'Starting');
    const eta = h('span.muted');
    const cancel = button('Cancel', { onclick: () => controller.abort() });
    body.replaceChildren(h('div.rendering', { role: 'status' }, h('div.render-media', null, preview), h('div.render-info', null, pctEl, h('div.bar', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' }, bar), h('p', null, stage, eta), h('p.muted.fine', null, 'You can switch tabs while this runs. Everything is made on your device.'), cancel)));
    const results = [];
    let error = null;
    const began = performance.now();
    try {
      for (let i = 0; i < list.length; i++) {
        const out = await exportOne({
          project: app.project, engine: app.engine, server: app.server, signal: controller.signal,
          settings: { ...s, start, end, target: list[i], time: app.time },
          onProgress: (p) => {
            const r = (i + p.ratio) / list.length;
            bar.style.transform = `scaleX(${r})`;
            pctEl.textContent = `${Math.floor(r * 100)}%`;
            document.title = `${Math.floor(r * 100)}% · MUSICA`;
            bar.parentElement.setAttribute('aria-valuenow', String(Math.floor(r * 100)));
            stage.textContent = `${p.stage}${list.length > 1 ? ` ${formatById(list[i]).name}, ${i + 1} of ${list.length}` : ''}`;
            const left = p.eta ? p.eta + (list.length - i - 1) * (p.eta / Math.max(0.02, 1 - p.ratio)) : 0;
            eta.textContent = left > 1 ? ` · ${left > 90 ? `${Math.ceil(left / 60)} min` : `${Math.ceil(left)} s`} left` : '';
          },
          onFrame: (c) => {
            const k = 420 / Math.max(c.width, c.height);
            const w = Math.round(c.width * k);
            const hh = Math.round(c.height * k);
            if (preview.width !== w || preview.height !== hh) {
              preview.width = w;
              preview.height = hh;
            }
            preview.getContext('2d').drawImage(c, 0, 0, w, hh);
          },
        });
        const m = app.meta();
        const name = `${safeName([m.artist, m.title].filter(Boolean).join(' - ') || app.project.name)}-${formatById(list[i]).ratio.replace(':', 'x')}.${out.ext}`;
        const res = { ...out, name, target: list[i], savedPath: '' };
        results.push(res);
        if (s.toFolder && app.server) {
          try {
            res.savedPath = (await saveToFolder(out.blob, name, folder || app.server.defaultExportDir)).savedPath;
          } catch (e) {
            res.notes.push(`${e.message} Use Download instead.`);
          }
        }
      }
    } catch (e) {
      error = e;
    } finally {
      lock?.release?.();
      pauseThumbs(false);
      app.setExporting(false);
      document.title = 'MUSICA';
      controller = null;
    }
    if (closed) return;
    if (error && !results.length) {
      if (error.name === 'AbortError') {
        draw();
        return;
      }
      console.error(error);
      body.replaceChildren(h('div.export-error', null, icon('info'), h('b', null, 'The export stopped'), h('p', null, error.message || 'Something went wrong while encoding.'), h('p.muted', null, 'Your design is safe. A lower resolution or frame rate often helps.'), button('Back to settings', { kind: 'primary', onclick: draw })));
      return;
    }
    done(results, (performance.now() - began) / 1000, error);
  }

  function done(results, took, error) {
    if (!results.some((r) => r.savedPath)) results.forEach((r, i) => setTimeout(() => downloadBlob(r.blob, r.name), i * 400));
    const canShare = (r) => navigator.canShare?.({ files: [new File([r.blob], r.name, { type: r.blob.type })] });
    body.replaceChildren(h('div.done', null,
      h('p.done-head', null, icon('check'), h('b', null, results.length > 1 ? `${results.length} exports ready` : 'Your export is ready'), h('span.muted', null, `Made in ${took < 60 ? `${took.toFixed(0)} s` : time(took)}`)),
      error ? h('p.note', null, icon('info'), error.name === 'AbortError' ? 'Stopped before the rest were finished.' : error.message) : null,
      h('div.done-list', null, results.map((r) => {
        const url = URL.createObjectURL(r.blob);
        urls.push(url);
        const still = r.ext === 'png' || r.ext === 'gif';
        return h('article', null,
          still ? h('img', { src: url, alt: 'Exported image' }) : h('video', { src: url, controls: true, playsInline: true, loop: true }),
          h('div', null, h('b', null, `${formatById(r.target).name} ${formatById(r.target).ratio}`), h('small.muted', null, `${r.width} × ${r.height} · ${r.codec} · ${bytes(r.blob.size)}`),
            r.savedPath ? h('code', null, r.savedPath) : null,
            r.notes.map((n) => h('p.note', null, icon('info'), n)),
            h('div.row-btns', null, button('Download', { onclick: () => downloadBlob(r.blob, r.name) }, 'export'),
              canShare(r) ? button('Share', { onclick: () => navigator.share({ files: [new File([r.blob], r.name, { type: r.blob.type })], text: caption(app) }).catch(() => {}) }, 'share') : null)));
      })),
      h('div.caption', null, h('pre', null, caption(app)), button('Copy caption', { onclick: () => navigator.clipboard.writeText(caption(app)).then(() => toast('Caption copied'), () => toast('Copying is blocked in this browser')) }, 'copy')),
      h('div.row-btns.end', null, button('Export more', { onclick: draw }), button('Done', { kind: 'primary', onclick: () => d.close() }))));
  }

  body.append(h('p.muted', null, 'Checking what this device can encode…'));
  capabilities(app.server).then((c) => {
    caps = c;
    if (!closed) draw();
  });
}
