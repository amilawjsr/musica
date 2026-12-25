/**
 * Render the gallery previews: musica_app/static/looks/NN.webp plus looks-index.js.
 * Run after changing looks.js, scenes*.js or a palette:  node tools/bake_looks.mjs
 * Needs Playwright with Chromium. Pages run in parallel; set JOBS to change how many.
 */
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../musica_app/static/', import.meta.url));
const out = join(root, 'looks');
const { LOOKS, SHEET, looksKey } = await import(join(root, 'looks.js'));
const jobs = Number(process.env.JOBS) || 4;
const per = SHEET.cols * SHEET.rows;
const sheets = Math.ceil(LOOKS.length / per);

const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname.slice(1);
  if (path === '') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html>');
  try {
    const body = await readFile(join(root, path.replace(/\.\./g, '')));
    return res.writeHead(200, { 'content-type': extname(path) === '.js' ? 'text/javascript' : 'application/octet-stream' }).end(body);
  } catch (_) {
    return res.writeHead(404).end();
  }
});
await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
const url = `http://127.0.0.1:${server.address().port}/`;

await mkdir(out, { recursive: true });
for (const f of await readdir(out)) if (/^\d+\.webp$/.test(f)) await rm(join(out, f));
const browser = await chromium.launch();
let next = 0;
await Promise.all(Array.from({ length: Math.min(jobs, sheets) }, async () => {
  const page = await browser.newPage();
  await page.goto(url);
  while (next < sheets) {
    const n = next++;
    const data = await page.evaluate(async ([n, per]) => {
      const { LOOKS, SHEET, lookParts } = await import('/looks.js');
      const { GLEngine } = await import('/gl-engine.js');
      const { PALETTES } = await import('/palettes.js');
      const { createSample, idleSample } = await import('/audio.js');
      if (!window.engine) {
        window.engine = new GLEngine(document.createElement('canvas'));
        window.engine.setSize(SHEET.w * 2, SHEET.h * 2);
      }
      const e = window.engine;
      const s = createSample();
      idleSample(8.05, 1, s);
      const c = document.createElement('canvas');
      c.width = SHEET.w * SHEET.cols;
      c.height = SHEET.h * SHEET.rows;
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      LOOKS.slice(n * per, (n + 1) * per).forEach((l, i) => {
        const p = lookParts(l);
        const { zoom, rotate, x: vx, y: vy, symmetry, values, seed } = p.scene;
        e.reset();
        e.render({ sceneId: l.scene, values, palette: PALETTES[l.palette], post: { ...p.post, trail: 0, grain: 0.05, hue: 0 }, view: { zoom, rotate, x: vx, y: vy }, sym: symmetry, sample: s, dt: 0.016, time: 8, flow: 9, seed, wait: true });
        x.drawImage(e.canvas, (i % SHEET.cols) * SHEET.w, Math.floor(i / SHEET.cols) * SHEET.h, SHEET.w, SHEET.h);
      });
      return c.toDataURL('image/webp', 0.74).split(',')[1];
    }, [n, per]);
    await writeFile(join(out, `${n}.webp`), Buffer.from(data, 'base64'));
  }
}));
await browser.close();
server.close();
await writeFile(join(root, 'looks-index.js'), `/* Written by tools/bake_looks.mjs. Do not edit. */\nexport const BAKED = ${JSON.stringify({ count: LOOKS.length, sheets, key: looksKey() })};\n`);
console.log(`${LOOKS.length} looks in ${sheets} sheets`);
