/**
 * MUSICA frontend tests. Plain Node, no dependencies:
 *   node tests/test_frontend.mjs
 * Pixels need a browser, so these cover data, project logic, analysis and file formats.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PRESETS, CATEGORIES } from '../musica_app/static/presets.js';
import { PALETTES, resolvePalette } from '../musica_app/static/palettes.js';
import { SCENES, SCENE_GROUPS, sceneById } from '../musica_app/static/scenes.js';
import { LAYER_TARGETS, LAYER_TYPES, SCENE_TARGETS, createLayer, parseLyrics } from '../musica_app/static/layers.js';
import { FORMATS, Store, clone, decodeLegacyPatch, decodeShare, defaultProject, encodeShare, sanitizeProject, setFormat } from '../musica_app/static/project.js';
import { TEMPLATES, TEMPLATE_CATEGORIES, applyTemplate } from '../musica_app/static/templates.js';
import { autoDirect, generate, generateBatch, mutate, readBrief } from '../musica_app/static/generator.js';
import { SOURCES, analyzeTrack } from '../musica_app/static/analysis.js';
import { activeCue } from '../musica_app/static/renderer.js';
import { estimateSize, frameSize, safeName, RESOLUTIONS } from '../musica_app/static/exporter.js';
import { MP4Muxer } from '../musica_app/static/mp4-muxer.js';
import { WebMMuxer } from '../musica_app/static/webm-muxer.js';
import { parseCommand } from '../musica_app/static/commands.js';
import { LOOKS, LOOK_CATEGORIES, SHEET, lookParts, looksKey, rankLooks } from '../musica_app/static/looks.js';
import { BAKED } from '../musica_app/static/looks-index.js';
import { STUDIO_ICONS } from '../musica_app/static/icons.js';
import { formatVisitCount, fetchGlobalVisitCount, COUNTER_PROVIDERS } from '../musica_app/static/visitor-counter.js';

const STATIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../musica_app/static');
const read = (f) => fs.readFileSync(path.join(STATIC_DIR, f), 'utf8');

let passed = 0;
async function test(name, fn) {
  await fn();
  console.log(`  \u2713 ${name}`);
  passed++;
}

console.log('\nMUSICA frontend tests\n');

await test('Every element app.js looks up exists in index.html, and every local file it links exists', () => {
  const html = read('index.html');
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const wanted = [...read('app.js').matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(wanted.length > 20);
  assert.deepEqual(wanted.filter((id) => !ids.has(id)), []);
  for (const [, f] of html.matchAll(/(?:href|src)="\.\/([^"]+)"/g)) assert.ok(fs.existsSync(path.join(STATIC_DIR, f)), f);
  for (const i of JSON.parse(read('manifest.webmanifest')).icons) assert.ok(fs.existsSync(path.join(STATIC_DIR, i.src)), i.src);
  for (const [, f] of read('styles.css').matchAll(/url\('\.\/([^']+)'\)/g)) assert.ok(fs.existsSync(path.join(STATIC_DIR, f)), f);
});

await test('Nothing is loaded from another host at startup', () => {
  assert.doesNotMatch(read('index.html'), /(?:src|href)="https?:/);
  assert.doesNotMatch(read('styles.css'), /url\(['"]?https?:/);
});

await test('120 classic presets have unique IDs and valid categories, palettes, and engines', () => {
  const validCats = new Set(CATEGORIES.map((c) => c.id));
  const validPalettes = new Set(Object.keys(PALETTES));
  const validEngines = new Set([
    'nebula', 'jellyfish', 'mandala', 'ferrofluid', 'aurora', 'quantum',
    'prism', 'eclipse', 'tunnel', 'terrain', 'attractor', 'plasma',
  ]);

  assert.ok(PRESETS.length >= 120, `Expected >=120 presets, got ${PRESETS.length}`);
  const seenIds = new Set();
  for (const p of PRESETS) {
    assert.ok(p.id && !seenIds.has(p.id), `Duplicate or empty preset ID: ${p.id}`);
    seenIds.add(p.id);
    assert.ok(validCats.has(p.category), `Invalid category "${p.category}" on ${p.id}`);
    assert.ok(validPalettes.has(p.palette), `Invalid palette "${p.palette}" on ${p.id}`);
    assert.ok(validEngines.has(p.engine), `Invalid engine "${p.engine}" on ${p.id}`);
  }
});

await test('Looks are valid, distinct and match their baked previews', () => {
  assert.ok(LOOKS.length >= 500);
  assert.equal(new Set(LOOKS.map((l) => l.id)).size, LOOKS.length);
  assert.equal(new Set(LOOKS.map((l) => l.name)).size, LOOKS.length);
  const categories = LOOK_CATEGORIES.map(([id]) => id);
  for (const l of LOOKS) {
    assert.ok(PALETTES[l.palette], l.id);
    assert.ok(categories.includes(l.category), l.id);
    assert.equal(sceneById(l.scene).id, l.scene);
    assert.equal(l.values.length, sceneById(l.scene).params.length, l.id);
    const parts = lookParts(l);
    const clean = sanitizeProject({ ...defaultProject(), ...parts });
    assert.deepEqual(clean.scene.values, parts.scene.values, l.id);
    assert.equal(clean.palette.id, l.palette);
  }
  for (const id of categories) assert.ok(LOOKS.some((l) => l.category === id), id);
  assert.equal(BAKED.count, LOOKS.length);
  assert.equal(BAKED.key, looksKey(), 'previews are out of date: run node tools/bake_looks.mjs');
  assert.equal(BAKED.sheets, Math.ceil(LOOKS.length / (SHEET.cols * SHEET.rows)));
  for (let i = 0; i < BAKED.sheets; i++) assert.ok(fs.statSync(path.join(STATIC_DIR, `looks/${i}.webp`)).size > 5000);
});

await test('Editing without scene changes edits the project itself', () => {
  const p = defaultProject();
  activeCue(p, 0).to.palette = { id: 'jade' };
  assert.equal(p.palette.id, 'jade');
});

await test('Scenes, layers and signals are complete and have icons', () => {
  assert.equal(new Set(SCENES.map((s) => s.id)).size, SCENES.length);
  for (const s of SCENES) {
    assert.ok(SCENE_GROUPS.includes(s.group), s.id);
    assert.equal(s.params.length, s.values.length, s.id);
    assert.ok(s.source.length > 50, s.id);
  }
  for (const t of LAYER_TYPES) {
    assert.ok(STUDIO_ICONS[t.type], `icon for ${t.type}`);
    assert.ok(t.styles.some(([id]) => id === createLayer(t.type).style), t.type);
  }
  for (const s of SOURCES) assert.ok(STUDIO_ICONS[s.id], `icon for ${s.id}`);
});

await test('Every template applies cleanly in every frame shape', () => {
  const cats = new Set(TEMPLATE_CATEGORIES);
  for (const t of TEMPLATES) {
    assert.ok(cats.has(t.category), t.id);
    for (const f of FORMATS) {
      const base = defaultProject();
      base.format = f.id;
      base.meta.title = 'Kept';
      const p = applyTemplate(t, base);
      assert.equal(p.format, f.id);
      assert.equal(p.meta.title, 'Kept');
      assert.ok(sceneById(p.scene.id) || p.scene.id.startsWith('classic:'), t.id);
      for (const l of p.layers) assert.ok(l.w > 0 && l.h > 0 && l.x > -0.2 && l.x < 1.2 && l.y > -0.2 && l.y < 1.2, `${t.id} ${f.id} ${l.type}`);
    }
  }
});

await test('sanitizeProject survives hostile input and clamps values', () => {
  for (const bad of [null, 1, 'x']) assert.throws(() => sanitizeProject(bad));
  for (const bad of [[], {}, { layers: 'no' }, { scene: { id: '__proto__' } }, { layers: [null, { type: 'nope' }] }]) {
    const p = sanitizeProject(bad);
    assert.ok(p.scene.id && Array.isArray(p.layers));
  }
  const p = sanitizeProject({ layers: [{ type: 'bars', opacity: 99, x: 'NaN', bindings: [{ source: 'evil', target: 'scale' }] }], assets: { a: 'https://tracker.example/x.png', b: 'javascript:alert(1)' } });
  assert.ok(p.layers[0].opacity <= 1);
  assert.equal(p.layers[0].bindings.length, 0);
  assert.deepEqual(Object.keys(p.assets), []);
});

await test('Store undoes, redoes and merges a drag into one step', () => {
  const s = new Store(defaultProject());
  s.commit((p) => { p.name = 'A'; });
  for (let i = 0; i < 10; i++) s.commit((p) => { p.gain = 1 + i / 100; }, 'drag');
  assert.equal(s.past.length, 2);
  s.undo();
  assert.equal(s.project.gain, 1);
  assert.equal(s.project.name, 'A');
  s.redo();
  assert.equal(s.project.gain, 1.09);
});

await test('Changing the frame and back restores the original layout', () => {
  const p = applyTemplate(TEMPLATES[0], defaultProject());
  const boxes = () => p.layers.map((l) => [l.x, l.y, l.w, l.h]);
  const before = clone(boxes());
  const first = p.format;
  setFormat(p, FORMATS.find((f) => f.w > f.h).id);
  setFormat(p, first);
  assert.deepEqual(boxes(), before);
});

await test('Share links round-trip, and version 4 links still open', () => {
  const p = applyTemplate(TEMPLATES[3], defaultProject());
  p.name = 'Ünïcode ✓';
  const q = decodeShare(encodeShare(p));
  assert.equal(q.name, p.name);
  assert.equal(q.scene.id, p.scene.id);
  assert.equal(q.layers.length, p.layers.length);
  assert.throws(() => decodeShare('%%%'));
  const old = Buffer.from(JSON.stringify({ n: [{ t: 'orb', c: '#ff0000', a: '#00ff00', o: 1, i: 1 }], l: [['bass', 0, 'scale', 1]] })).toString('base64url');
  assert.equal(decodeLegacyPatch(old).layers[0].bindings[0].source, 'bass');
});

await test('The brief is understood, and generation is repeatable, varied and respects locks', () => {
  const b = readBrief('dark techno with vinyl, "OUT NOW"');
  assert.equal(b.text, 'OUT NOW');
  assert.ok(b.understood.length >= 2);
  const base = defaultProject();
  assert.deepEqual(generate({ base, seed: 7 }).scene, generate({ base, seed: 7 }).scene);
  const batch = generateBatch({ base, seed: 3 });
  assert.equal(batch.length, 6);
  assert.ok(new Set(batch.map((p) => p.scene.id)).size >= 5);
  const locked = generate({ base, seed: 9, lock: { palette: true, scene: true } });
  assert.equal(locked.scene.id, base.scene.id);
  assert.deepEqual(resolvePalette(locked.palette), resolvePalette(base.palette));
  for (const p of [...batch, mutate(batch[0], 5)]) assert.doesNotThrow(() => sanitizeProject(clone(p)));
});

// Eight seconds quiet, eight loud, at 120 BPM.
const SR = 22050;
const song = new Float32Array(SR * 16);
for (let i = 0; i < song.length; i++) {
  const t = i / SR;
  const loud = t < 8 ? 0.25 : 1;
  const b = t % 0.5;
  song[i] = loud * (0.8 * Math.sin(2 * Math.PI * 58 * b) * Math.exp(-b * 14) + 0.15 * Math.sin(2 * Math.PI * 440 * t));
}
const analysis = analyzeTrack(song, SR);

await test('Analysis finds the tempo and the loud half of a synthetic song', () => {
  const near = [60, 120, 240].some((x) => Math.abs(analysis.profile.bpm - x) <= 3);
  assert.ok(near, `BPM ${analysis.profile.bpm}`);
  assert.ok(Math.abs(analysis.duration - 16) < 0.2);
  assert.ok(analysis.profile.drops[15] !== undefined);
  const mean = (a, z) => {
    let s = 0;
    for (let f = Math.floor(a * analysis.fps); f < z * analysis.fps; f++) s += analysis.energy[f];
    return s;
  };
  assert.ok(mean(9, 15) > mean(1, 7));
});

await test('Auto-director places ordered cues that the renderer resolves', () => {
  const p = defaultProject();
  const sections = [0, 10, 20, 30].map((start, i) => ({ start, end: start + 10, level: i / 3, label: 'Section' }));
  p.cues = autoDirect(p, { ...analysis, duration: 40, sections }, { seed: 2 });
  assert.ok(p.cues.length >= 2);
  assert.ok(p.cues.every((c, i) => !i || c.t > p.cues[i - 1].t));
  assert.equal(activeCue(p, 0).index, -1);
  const last = p.cues.length - 1;
  assert.equal(activeCue(p, 39).index, last);
  assert.equal(activeCue(p, 39).to.scene.id, p.cues[last].scene.id);
});

await test('Typed wiring maps plain words to signals, elements and targets', () => {
  assert.deepEqual(parseCommand('connect kick vinyl spin'), { verb: 'connect', source: 'subBass', element: 'vinyl_disc', target: 'spin' });
  assert.deepEqual(parseCommand('/connect the vocals to scene zoom'), { verb: 'connect', source: 'mid', element: 'scene', target: 'zoom' });
  assert.deepEqual(parseCommand('add lyrics'), { verb: 'add', element: 'lyrics' });
  assert.equal(parseCommand('hello there'), null);
  assert.ok(SCENE_TARGETS.length && LAYER_TARGETS.length);
});

await test('Lyrics parse as plain lines or LRC', () => {
  assert.equal(parseLyrics('one\ntwo', 10).timed, false);
  const l = parseLyrics('[00:01.50] one\n[00:04.00] two', 10);
  assert.equal(l.timed, true);
  assert.equal(l.lines[0].text, 'one');
});

await test('Export sizes are even, match their ratio, and estimates grow with quality', () => {
  for (const f of FORMATS) {
    for (const r of RESOLUTIONS) {
      const s = frameSize(f.id, r.id);
      assert.ok(s.width % 2 === 0 && s.height % 2 === 0);
      assert.ok(Math.abs(s.width / s.height - f.w / f.h) < 0.02, `${f.id} ${r.id}`);
    }
  }
  const o = { format: 'mp4', short: 1080, fps: 30, seconds: 30, target: FORMATS[0].id };
  assert.ok(estimateSize({ ...o, quality: 'max' }) > estimateSize({ ...o, quality: 'compact' }));
  assert.equal(safeName('A / B - C?'), 'A-B-C');
});

await test('WebMMuxer produces a valid EBML/WebM binary container with video + Opus audio tracks', async () => {
  const muxer = new WebMMuxer({ width: 1080, height: 1920, videoCodec: 'V_VP9' });

  const makeChunk = (bytes, timestampUs, type = 'key') => ({
    byteLength: bytes.length,
    timestamp: timestampUs,
    type,
    copyTo: (dest) => dest.set(bytes),
  });

  muxer.addVideoChunk(makeChunk(new Uint8Array([0x82, 0x49, 0x83, 0x42, 0x00, 0x01]), 0, 'key'));
  muxer.addAudioChunk(makeChunk(new Uint8Array([0xfc, 0xff, 0xfe, 0x01]), 0, 'key'));
  muxer.addVideoChunk(makeChunk(new Uint8Array([0x01, 0x02, 0x03, 0x04]), 33333, 'delta'));
  muxer.addAudioChunk(makeChunk(new Uint8Array([0xfc, 0xaa, 0xbb, 0xcc]), 20000, 'key'));

  const blob = muxer.finalize();
  assert.equal(blob.type, 'video/webm');
  const buf = new Uint8Array(await blob.arrayBuffer());
  assert.ok(buf.length > 100);

  // EBML Magic Header: 0x1A 0x45 0xDF 0xA3
  assert.deepEqual([...buf.slice(0, 4)], [0x1a, 0x45, 0xdf, 0xa3]);

  const ascii = Buffer.from(buf).toString('latin1');
  assert.ok(ascii.includes('webm'), 'Missing webm DocType');
  assert.ok(ascii.includes('V_VP9'), 'Missing V_VP9 video codec');
  assert.ok(ascii.includes('A_OPUS'), 'Missing A_OPUS audio codec');
  assert.ok(ascii.includes('OpusHead'), 'Missing OpusHead CodecPrivate');
});

await test('MP4Muxer writes a fast-start file that FFmpeg decodes, with AAC sound', () => {
  const adts = [];
  const nals = [];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'musica-'));
  const run = (args) => spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { encoding: 'utf8' });
  const has = spawnSync('ffmpeg', ['-version']).status === 0
    && run(['-f', 'lavfi', '-i', 'testsrc=s=128x128:r=30:d=1', '-c:v', 'libx264', '-bf', '0', '-pix_fmt', 'yuv420p', '-x264-params', 'aud=1:repeat-headers=1', path.join(dir, 'v.h264')]).status === 0
    && run(['-f', 'lavfi', '-i', 'sine=440:r=48000:d=1', '-ac', '2', '-c:a', 'aac', path.join(dir, 'a.aac')]).status === 0;
  const chunk = (data, i, type, us) => ({ byteLength: data.length, timestamp: Math.round(i * us), duration: Math.round(us), type, copyTo: (d) => d.set(data) });
  const mux = new MP4Muxer({ width: 128, height: 128, fps: 30, audio: { codec: 'aac', sampleRate: 48000, channels: 2 } });
  if (!has) {
    const avcC = Uint8Array.from([1, 66, 0, 30, 255, 224, 0]);
    mux.addVideoChunk(chunk(Uint8Array.from([0, 0, 0, 1, 9]), 0, 'key', 33333), { decoderConfig: { description: avcC } });
    mux.addAudioChunk(chunk(Uint8Array.from([1, 2, 3]), 0, 'key', 21333));
  } else {
    // Split Annex B into NAL units, then regroup per frame with length prefixes, as WebCodecs does.
    const v = fs.readFileSync(path.join(dir, 'v.h264'));
    for (let i = 0, start = -1; i <= v.length; i++) {
      const code = i === v.length || (v[i] === 0 && v[i + 1] === 0 && v[i + 2] === 1);
      if (!code) continue;
      if (start >= 0) nals.push(v.subarray(start, i < v.length && v[i - 1] === 0 ? i - 1 : i));
      start = i + 3;
      i += 2;
    }
    const sps = nals.find((n) => (n[0] & 31) === 7);
    const pps = nals.find((n) => (n[0] & 31) === 8);
    const avcC = Buffer.concat([Buffer.from([1, sps[1], sps[2], sps[3], 255, 225, sps.length >> 8, sps.length & 255]), sps, Buffer.from([1, pps.length >> 8, pps.length & 255]), pps]);
    const frames = [];
    for (const n of nals) {
      const type = n[0] & 31;
      if (type === 9) frames.push({ parts: [], key: false });
      else if (type === 1 || type === 5) {
        const len = Buffer.alloc(4);
        len.writeUInt32BE(n.length);
        frames[frames.length - 1].parts.push(len, n);
        if (type === 5) frames[frames.length - 1].key = true;
      }
    }
    frames.forEach((f, i) => mux.addVideoChunk(chunk(Buffer.concat(f.parts), i, f.key ? 'key' : 'delta', 1e6 / 30), i ? undefined : { decoderConfig: { description: avcC } }));
    const a = fs.readFileSync(path.join(dir, 'a.aac'));
    for (let i = 0; i < a.length;) {
      const len = ((a[i + 3] & 3) << 11) | (a[i + 4] << 3) | (a[i + 5] >> 5);
      adts.push(a.subarray(i + 7, i + len));
      i += len;
    }
    adts.forEach((x, i) => mux.addAudioChunk(chunk(x, i, 'key', (1024 / 48000) * 1e6)));
  }
  const out = mux.finalize();
  return Promise.resolve(out instanceof Blob ? out.arrayBuffer() : out).then((buf) => {
    const file = Buffer.from(buf);
    assert.equal(file.toString('latin1', 4, 8), 'ftyp');
    assert.ok(file.indexOf('moov') < file.indexOf('mdat'), 'moov comes first');
    if (has) {
      const p = path.join(dir, 'o.mp4');
      fs.writeFileSync(p, file);
      const r = run(['-i', p, '-f', 'null', '-']);
      assert.equal(r.status, 0);
      assert.equal(r.stderr, '');
      const probe = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_name,nb_read_frames', '-of', 'csv=p=0', p], { encoding: 'utf8' }).stdout;
      assert.match(probe, /h264,30/);
      assert.match(probe, /aac,4[0-9]/);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

await test('Visitor counter formats numbers and falls back across providers cleanly', async () => {
  assert.equal(formatVisitCount(0), '0');
  assert.equal(formatVisitCount(1248), '1,248');
  assert.equal(formatVisitCount(NaN), '--');
  assert.ok(COUNTER_PROVIDERS.length >= 2);

  let calls = 0;
  const mockFetch = async () => {
    calls++;
    if (calls === 1) return { ok: false, json: async () => ({}) };
    return { ok: true, json: async () => ({ value: 4209 }) };
  };

  const res = await fetchGlobalVisitCount({ shouldIncrement: true, fetchImpl: mockFetch });
  assert.equal(calls, 2);
  assert.deepEqual(res, { count: 4209, source: 'abacus' });
});

console.log(`\n${passed} tests passed\n`);
