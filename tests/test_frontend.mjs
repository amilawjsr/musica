/**
 * Automated Node.js test suite for MUSICA frontend modules:
 * - DOM ID integrity (app.js <-> index.html)
 * - 120 presets schema, uniqueness, categories, palettes & engines
 * - VisualEditor layer CRUD & serialization
 * - WebMMuxer EBML binary output structure
 * - Social media FORM_FACTORS validation
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PRESETS, PALETTES, CATEGORIES } from '../musica_app/static/presets.js';
import { VisualEditor, COMPONENT_TYPES, STARTER_TEMPLATES } from '../musica_app/static/editor.js';
import { WebMMuxer } from '../musica_app/static/webm-muxer.js';
import { FORM_FACTORS, VIDEO_FORMATS } from '../musica_app/static/exporter.js';
import { formatVisitCount, fetchGlobalVisitCount, COUNTER_PROVIDERS } from '../musica_app/static/visitor-counter.js';
import { PatchGraph, MUSICAL_CONSTITUENTS, REACTION_TARGETS, SURPRISE_ARCHETYPES, executeSlashCommand } from '../musica_app/static/patch-canvas.js';
import { AudioEngine } from '../musica_app/static/audio.js';
import { STUDIO_ICONS, iconSvg } from '../musica_app/static/icons.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC_DIR = path.resolve(__dirname, '../musica_app/static');

let passed = 0;
async function test(name, fn) {
  await fn();
  console.log(`  ✓ ${name}`);
  passed++;
}

console.log('\n✦ Running MUSICA Frontend Test Suite...\n');

await test('All DOM IDs referenced in app.js exist in index.html', () => {
  const html = fs.readFileSync(path.join(STATIC_DIR, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(STATIC_DIR, 'app.js'), 'utf8');
  const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const jsIds = [...appJs.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);

  assert.ok(jsIds.length > 40, `Expected >40 DOM lookups in app.js, found ${jsIds.length}`);
  const missing = jsIds.filter((id) => !htmlIds.has(id));
  assert.deepEqual(missing, [], `Missing DOM IDs in index.html: ${missing.join(', ')}`);
});

await test('120+ presets have unique IDs and valid categories, palettes, and engines', () => {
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

await test('VisualEditor supports 16 components, Starter Templates, Undo/Redo, Lock & Audio Mapping', () => {
  const ed = new VisualEditor();
  assert.equal(COMPONENT_TYPES.length, 16);
  assert.ok(STARTER_TEMPLATES.length >= 4);

  for (const spec of COMPONENT_TYPES) {
    const layer = ed.addLayer(spec.type);
    assert.equal(layer.type, spec.type);
    assert.ok(layer.x >= 0 && layer.x <= 1);
    assert.ok(layer.y >= 0 && layer.y <= 1);
  }
  assert.equal(ed.layers.length, 16);

  const firstId = ed.layers[0].id;
  ed.updateLayer(firstId, { opacity: 0.5, x: 0.25, band: 'subBass', mapTarget: 'spin', locked: true }, true);
  assert.equal(ed.layers[0].band, 'subBass');
  assert.equal(ed.layers[0].mapTarget, 'spin');
  assert.equal(ed.layers[0].locked, true);

  assert.ok(ed.canUndo);
  ed.undo();
  assert.equal(ed.layers[0].locked, false);
  assert.ok(ed.canRedo);
  ed.redo();
  assert.equal(ed.layers[0].locked, true);

  ed.applyStarterTemplate(STARTER_TEMPLATES[0]);
  assert.equal(ed.layers.length, STARTER_TEMPLATES[0].layers.length);

  ed.clearLayers();
  assert.equal(ed.layers.length, 0);
});

await test('Modern VIDEO_FORMATS include MP4 H.264, HEVC H.265, MOV, WebM, and GIF', () => {
  const ids = new Set(VIDEO_FORMATS.map((f) => f.id));
  for (const req of ['mp4', 'hevc', 'mov', 'webm', 'gif']) {
    assert.ok(ids.has(req), `Missing video format: ${req}`);
  }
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

await test('All social media FORM_FACTORS have valid HD and Fast dimensions', () => {
  assert.ok(FORM_FACTORS.length >= 5);
  for (const fmt of FORM_FACTORS) {
    assert.ok(fmt.hd.w >= 720 && fmt.hd.h >= 720, `Invalid HD size for ${fmt.id}`);
    assert.ok(fmt.fast.w >= 480 && fmt.fast.h >= 480, `Invalid Fast size for ${fmt.id}`);
    assert.equal(fmt.hd.w % 2, 0, `HD width must be even for H.264 on ${fmt.id}`);
    assert.equal(fmt.hd.h % 2, 0, `HD height must be even for H.264 on ${fmt.id}`);
  }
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

await test('Song Decomposer & PatchGraph wire musical constituents, randomize, and compile into VisualEditor layers', () => {
  assert.equal(MUSICAL_CONSTITUENTS.length, 10);
  assert.ok(REACTION_TARGETS.length >= 6);
  assert.equal(AudioEngine.hzToNoteName(440), 'A4');
  assert.equal(AudioEngine.hzToNoteName(261.63), 'C4');

  const graph = new PatchGraph();
  const auto = graph.smartAutoMap(
    {
      bpm: 124,
      dominantHz: 262,
      dominantNote: 'C4',
      profileTag: 'Bass & Beat Driven',
      strengths: { subBass: 0.9, beat: 0.85, mid: 0.6, pitch: 0.7, high: 0.5, transient: 0.8, bass: 0.8, energy: 0.8, centroid: 0.6, spread: 0.5 },
    },
    PRESETS,
    PALETTES
  );
  assert.ok(auto.nodes >= 4);
  assert.ok(auto.connections >= 5);

  const ed = new VisualEditor();
  const mockVisual = { applied: null, applyPreset(p) { this.applied = p.id; } };
  const compiled = graph.compile(mockVisual, ed, PRESETS);
  assert.equal(compiled.elementCount, auto.nodes);
  assert.equal(compiled.connectionCount, auto.connections);
  assert.equal(ed.layers.length, auto.nodes);
  assert.ok(ed.layers.some((l) => Array.isArray(l.bindings) && l.bindings.length >= 2));

  assert.ok(SURPRISE_ARCHETYPES.length >= 6);
  const rand = graph.randomizePatch(PRESETS, PALETTES);
  assert.ok(rand.nodes >= 4 && rand.connections >= 4 && typeof rand.archetypeName === 'string');

  const slashRes = executeSlashCommand('/connect kick vinyl spin', graph);
  assert.equal(slashRes.ok, true);
  assert.ok(graph.nodes.some((n) => n.type === 'vinyl_disc'));
  assert.ok(graph.connections.some((c) => c.sourceId === 'subBass' && c.target === 'spin'));

  const discRes = executeSlashCommand('/disconnect all', graph);
  assert.equal(discRes.ok, true);
  assert.equal(graph.connections.length, 0);
});

await test('Bespoke SVG icon set covers all 10 musical dimensions, 16 visual elements, and studio actions', () => {
  for (const m of MUSICAL_CONSTITUENTS) {
    assert.ok(STUDIO_ICONS[m.id]?.includes('<svg'), `Missing bespoke SVG icon for musical constituent: ${m.id}`);
  }
  for (const c of COMPONENT_TYPES) {
    assert.ok(STUDIO_ICONS[c.type]?.includes('<svg'), `Missing bespoke SVG icon for visual element: ${c.type}`);
  }
  for (const act of ['upload', 'demo', 'export', 'automap', 'surprise', 'compile', 'fullscreen', 'star', 'fork', 'coffee', 'mic', 'share', 'drop']) {
    assert.ok(iconSvg(act).includes('<svg'), `Missing bespoke SVG icon for action: ${act}`);
  }
});

await test('Viral Drop Detector and Shareable Patch URL serialization round-trip cleanly', () => {
  const frames = [];
  for (let i = 0; i < 400; i++) {
    const isDrop = i >= 180 && i < 330;
    frames.push({
      timeSec: i / 10,
      energy: isDrop ? 0.95 : 0.2,
      subBass: isDrop ? 0.9 : 0.15,
      transient: isDrop ? 0.85 : 0.1,
      beat: isDrop ? 0.8 : 0.1,
    });
  }
  const best15 = AudioEngine.findBestDropWindow(frames, 15, 10);
  assert.ok(best15.start >= 16 && best15.start <= 20, `Expected drop around 18s, got ${best15.start}`);
  assert.equal(best15.end - best15.start, 15);

  const g1 = new PatchGraph();
  const n1 = g1.addVisualNode('chrome_ribbon', { color: '#111111', accent: '#22d3ee' });
  const n2 = g1.addVisualNode('orbital_constellation', { color: '#ffffff', accent: '#6366f1' });
  g1.connect('mid', n1.id, 'glow');
  g1.connect('pitch', n2.id, 'spin');
  const encoded = g1.serializeToHash();
  assert.ok(encoded.length > 20);

  const g2 = new PatchGraph();
  assert.equal(g2.deserializeFromHash(encoded), true);
  assert.equal(g2.nodes.length, 2);
  assert.equal(g2.connections.length, 2);
  assert.equal(g2.nodes[0].type, 'chrome_ribbon');
  assert.equal(g2.nodes[1].type, 'orbital_constellation');
});

console.log(`\n✓ All ${passed} frontend test suites passed!\n`);
