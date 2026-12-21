// Fails if tracked files or commit messages contain an email address or a private term.
// Private terms (your name, say) go one per line in .privacy-terms, which is gitignored,
// so the list itself is never committed.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const ALLOWED_EMAILS = new Set(['noreply@anthropic.com', 'noreply@github.com']);
const EMAIL = /[\w.+-]+@(?!\d+x\.)[\w-]+\.[\w.-]+/g;
const SKIP = /^(package-lock\.json|node_modules\/)|\.(png|jpe?g|webp|ico|woff2?|ogg|m4a)$/;

const terms = existsSync('.privacy-terms')
  ? readFileSync('.privacy-terms', 'utf8').split('\n').map((t) => t.trim().toLowerCase()).filter(Boolean)
  : [];

const hits = [];
function scan(where, text) {
  for (const m of text.match(EMAIL) ?? []) if (!ALLOWED_EMAILS.has(m.toLowerCase()) && !m.includes('noreply')) hits.push(`${where}: email address`);
  const low = text.toLowerCase();
  for (const t of terms) if (low.includes(t)) hits.push(`${where}: private term from .privacy-terms`);
}

const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter((f) => f && !SKIP.test(f) && existsSync(f));
for (const f of files) scan(f, readFileSync(f, 'utf8'));
// Commit bodies only: author fields are git metadata, not content we write.
const log = execSync('git log --format=%H%x00%B%x01', { encoding: 'utf8' });
for (const entry of log.split('\x01')) {
  const [hash, body] = entry.trim().split('\x00');
  if (hash && body) scan(`commit ${hash.slice(0, 7)}`, body);
}

if (hits.length) {
  console.error(`privacy: ${hits.length} problem(s)\n` + [...new Set(hits)].join('\n'));
  process.exit(1);
}
console.log(`privacy: ok (${files.length} files, ${terms.length} private terms)`);
