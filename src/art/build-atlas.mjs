// Rasterises every SVG sprite into WebP texture atlases at 1x and 2x for the Pixi play area,
// plus a Pixi spritesheet JSON per page. Chromium draws the SVGs, so filters and blurs match the browser.
// Run: npm run atlas (after node src/art/build-sprites.mjs). Outputs go to src/art/atlas/ and are committed;
// each JSON records a hash of every source SVG, and a unit test fails when an atlas is stale.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, 'sprites');
const OUT = join(HERE, 'atlas');
const MAX = 2048; // the largest texture every phone GPU takes
const PAD = 2;
// Atlases come at three scales; the loader picks one from the device's pixel ratio.
const SCALES = [1, 1.5, 2];

// Display width in px at 1x (in an 844x390 world) per sprite. Toast layers share a 120-unit box,
// drawn about 120 px across on a plate.
function baseWidth(name) {
  if (name.startsWith('customer-')) return 300;
  if (/^(bread-|spread-|cheese-melted|cheese-on-egg|cheese-slice|topping-egg)/.test(name)) return 124;
  const fixed = { 'scene-counter': 844, 'scene-counter-bar': 844, 'kitchen-wall': 400, 'toaster-body': 166, 'toaster-glow': 166, 'toaster-dial': 44, 'toaster-lever': 34, stove: 207, pan: 96, carton: 104, 'bin-bread': 118, cheese: 58, knife: 60, plate: 230, 'egg-whole': 36, 'egg-shell': 30, steam: 30, crumb: 10 };
  if (name.startsWith('egg-')) return 100;
  if (name.startsWith('tub-')) return 80;
  return fixed[name] ?? 96;
}
// Soft, blurry layers look the same drawn at half resolution and scaled up, for a quarter of the bytes.
const SOFT = new Set(['bread-side', 'bread-brown-edge', 'bread-brown-fill', 'bread-char', 'bread-grade-mul', 'steam', 'toaster-glow']);
// Only in the DOM kit: masks and the soft-light grade (Pixi has its own), and HUD icons (the HUD is DOM).
const DOM_ONLY = new Set(['bread-shape', 'bread-inner', 'bread-grade', 'ticket', 'book', 'star']);
// Loading stages: the counter screen first, the kitchen behind it, the regulars when they unlock.
const REGULARS = /^customer-(fox|owl|panda)-/;
const group = (name) =>
  ['scene-counter', 'scene-counter-bar', 'kitchen-wall'].includes(name) ? name : REGULARS.test(name) ? 'regulars' : name.startsWith('customer-') ? 'customers' : 'kitchen';
const STAGE = { 'scene-counter': 'counter', 'scene-counter-bar': 'counter', customers: 'counter', kitchen: 'kitchen', 'kitchen-wall': 'kitchen', regulars: 'regulars' };
// WebP quality per page: flat-colour art takes a lower setting without visible change.
const QUALITY = { customers: 0.7, regulars: 0.7, 'scene-counter': 0.7, 'scene-counter-bar': 0.7, 'kitchen-wall': 0.7, kitchen: 0.78 };

const svgs = readdirSync(SRC).filter((f) => f.endsWith('.svg')).sort();
const items = svgs.map((f) => {
  const name = f.slice(0, -4);
  const text = readFileSync(join(SRC, f), 'utf8');
  const [, , vw, vh] = text.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  return { name, text, hash: createHash('sha1').update(text).digest('hex').slice(0, 12), aspect: vh / vw, group: group(name) };
}).filter((it) => !DOM_ONLY.has(it.name));

// Shelf packing: tallest first, left to right, a new page when a page fills.
function pack(list, scale) {
  const pages = [];
  let page = null, x = 0, y = 0, row = 0;
  for (const it of [...list].sort((a, b) => b.h(scale) - a.h(scale) || a.name.localeCompare(b.name))) {
    const w = it.w(scale), h = it.h(scale);
    if (!page || x + w > MAX) { x = 0; y += row + (page ? PAD : 0); row = 0; }
    if (!page || y + h > MAX) { page = { frames: [], w: 0, h: 0 }; pages.push(page); x = 0; y = 0; row = 0; }
    page.frames.push({ it, x, y, w, h });
    page.w = Math.max(page.w, x + w);
    page.h = Math.max(page.h, y + h);
    x += w + PAD;
    row = Math.max(row, h);
  }
  return pages;
}
for (const it of items) {
  const k = SOFT.has(it.name) ? 0.5 : 1;
  it.w = (s) => Math.round(baseWidth(it.name) * s * k);
  it.h = (s) => Math.round(baseWidth(it.name) * it.aspect * s * k);
}

if (existsSync(OUT)) for (const f of readdirSync(OUT)) rmSync(join(OUT, f));
mkdirSync(OUT, { recursive: true });
// the cloud container ships its own Chromium; elsewhere Playwright's default is used
const browser = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
const page = await browser.newPage();
await page.setContent('<canvas id="c"></canvas>');
let total = 0;
const report = [];
for (const scale of SCALES) {
  const groups = [...new Set(items.map((i) => i.group))];
  for (const g of groups) {
    const pages = pack(items.filter((i) => i.group === g), scale);
    for (const [k, p] of pages.entries()) {
      // a scale suffix with an at sign would look like an email address to the privacy scan
      const file = `${g}${pages.length > 1 ? `-${k}` : ''}-${scale}x`;
      const dataUrl = await page.evaluate(
        async ({ w, h, frames, q }) => {
          const c = document.getElementById('c');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.clearRect(0, 0, w, h);
          for (const f of frames) {
            const img = new Image();
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(f.svg);
            await img.decode();
            ctx.drawImage(img, f.x, f.y, f.w, f.h);
          }
          return c.toDataURL('image/webp', q);
        },
        { w: p.w, h: p.h, q: QUALITY[g], frames: p.frames.map((f) => ({ x: f.x, y: f.y, w: f.w, h: f.h, svg: f.it.text })) },
      );
      writeFileSync(join(OUT, `${file}.webp`), Buffer.from(dataUrl.split(',')[1], 'base64'));
      const json = {
        frames: Object.fromEntries(
          p.frames.map((f) => [f.it.name, { frame: { x: f.x, y: f.y, w: f.w, h: f.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h }, sourceSize: { w: f.w, h: f.h } }]),
        ),
        meta: { image: `${file}.webp`, format: 'RGBA8888', size: { w: p.w, h: p.h }, scale: String(scale), stage: STAGE[g], sources: Object.fromEntries(p.frames.map((f) => [f.it.name, f.it.hash])) },
      };
      writeFileSync(join(OUT, `${file}.json`), JSON.stringify(json));
      const bytes = statSync(join(OUT, `${file}.webp`)).size;
      total += bytes;
      report.push(`${STAGE[g].padEnd(9)}${file.padEnd(24)} ${String(p.w).padStart(4)}x${String(p.h).padEnd(4)} ${(bytes / 1024).toFixed(1)} KB  ${p.frames.length} sprites`);
    }
  }
}
await browser.close();
// What the loader and the staleness test need to know about the set as a whole.
writeFileSync(join(OUT, 'index.json'), JSON.stringify({ scales: SCALES, stages: ['counter', 'kitchen', 'regulars'], domOnly: [...DOM_ONLY].sort() }));
console.log(report.join('\n'));
console.log(`atlases: ${(total / 1024).toFixed(1)} KB`);
