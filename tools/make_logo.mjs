/**
 * Draws the MUSICA logo and writes every size the app and packages use.
 *   node tools/make_logo.mjs      (needs Playwright with Chromium)
 * Two arches, the app's signature scene, folded into an "m" whose legs stand at
 * different heights like sound levels.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATIC = path.join(ROOT, 'musica_app/static');
const FRONT = 'M104 330V202a76 76 0 0 1 152 0V386';
const BACK = 'M256 232V202a76 76 0 0 1 152 0V300';

/** rx: corner radius of the tile. scale: size of the mark. inset: clear space around the tile. */
function logo({ rx = 116, scale = 1, inset = 0 } = {}) {
  const k = (512 - inset * 2) / 512;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="MUSICA">
  <defs>
    <radialGradient id="tile" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#2a1746"/><stop offset=".55" stop-color="#150c26"/><stop offset="1" stop-color="#0a0712"/></radialGradient>
    <linearGradient id="front" gradientUnits="userSpaceOnUse" x1="84" y1="130" x2="296" y2="386"><stop offset="0" stop-color="#fff1d2"/><stop offset=".38" stop-color="#ffb067"/><stop offset=".7" stop-color="#ff5f6d"/><stop offset="1" stop-color="#f02d86"/></linearGradient>
    <linearGradient id="back" gradientUnits="userSpaceOnUse" x1="256" y1="140" x2="428" y2="300"><stop offset="0" stop-color="#ff6a6f"/><stop offset=".35" stop-color="#e93a9a"/><stop offset=".7" stop-color="#8f3df0"/><stop offset="1" stop-color="#4f6bff"/></linearGradient>
    <mask id="fold" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><path d="${BACK}" fill="none" stroke="#fff" stroke-width="70" stroke-linecap="round"/></mask>
    <filter id="soft" filterUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><feGaussianBlur stdDeviation="13"/></filter>
  </defs>
  <g transform="translate(${inset} ${inset}) scale(${k})">
    <rect width="512" height="512" rx="${rx}" fill="url(#tile)"/>
    <g transform="translate(256 256) scale(${scale}) translate(-256 -256)" fill="none" stroke-width="70" stroke-linecap="round">
      <path d="${BACK}" stroke="url(#back)"/>
      <g mask="url(#fold)"><path d="${FRONT}" transform="translate(12 4)" stroke="#3a0640" stroke-opacity=".75" filter="url(#soft)"/></g>
      <path d="${FRONT}" stroke="url(#front)"/>
    </g>
  </g>
</svg>
`;
}

fs.writeFileSync(path.join(STATIC, 'logo.svg'), logo());
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
for (const [file, size, options] of [
  [path.join(STATIC, 'icon.png'), 512, { rx: 0, scale: 0.92 }], // Home screens round the corners themselves.
  [path.join(STATIC, 'icon-maskable.png'), 512, { rx: 0, scale: 0.74 }], // Android may crop to a circle.
  [path.join(ROOT, 'assets/musica-icon.png'), 1024, { inset: 50 }], // Desktop icons keep clear space.
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${logo(options)}`);
  await page.screenshot({ path: file, omitBackground: true });
  await page.close();
}
await browser.close();
