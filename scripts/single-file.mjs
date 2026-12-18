// Turns dist/ into one self-contained HTML body (script, styles and font inlined) for the private phone-play artifact.
// Usage: npm run build && node scripts/single-file.mjs <output.html>
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const out = process.argv[2];
if (!out) throw new Error('usage: node scripts/single-file.mjs <output.html>');
const dist = 'dist';
const html = readFileSync(join(dist, 'index.html'), 'utf8');

const css = [...html.matchAll(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"/g)].map((m) => readFileSync(join(dist, m[1]), 'utf8')).join('\n')
  .replace(/url\(([^)]*?\.woff2)\)/g, (_, p) => `url(data:font/woff2;base64,${readFileSync(join(dist, 'assets', basename(p.replace(/["']/g, '')))).toString('base64')})`);
const js = [...html.matchAll(/<script type="module"[^>]*src="\.\/([^"]+)"/g)].map((m) => readFileSync(join(dist, m[1]), 'utf8')).join('\n');

const page = `<title>Good Toast, Great Toast</title>
<meta name="claude:search" content="A cute landscape café game about toast. Customers order in riddles; you toast bread, fry eggs, spread, top and cut by hand with touch gestures, then serve them. Three-minute days, star reviews, regulars and a shop between days. Play on a phone held sideways. Similar to cosy café sim games.">
<style>${css}</style>
<div id="app"></div>
<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>
`;
writeFileSync(out, page);
console.log(`${out}: ${(page.length / 1024).toFixed(0)} KB`);
