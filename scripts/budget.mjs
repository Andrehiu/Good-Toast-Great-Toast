// Fails when the built JS and CSS grow past the budget (gzip, every chunk, including renderers a phone never loads).
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 300;
const dir = 'dist/assets';
const files = readdirSync(dir).filter((f) => /\.(js|css)$/.test(f));
const total = files.reduce((a, f) => a + gzipSync(readFileSync(`${dir}/${f}`)).length, 0) / 1024;
console.log(`budget: ${total.toFixed(1)} KB gzip of ${BUDGET_KB} KB (${files.length} files)`);
if (total > BUDGET_KB) {
  console.error('over budget');
  process.exit(1);
}
