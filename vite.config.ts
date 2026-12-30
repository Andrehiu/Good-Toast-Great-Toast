import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { serviceWorker } from './scripts/service-worker';

/** Writes dist/sw.js after the build: the app shell is cached on install, everything else the game asks for is cached as it is used. */
function offline(): Plugin {
  let out = 'dist';
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
  return {
    name: 'offline',
    apply: 'build',
    configResolved: (c) => void (out = c.build.outDir),
    closeBundle() {
      const all = walk(out).map((f) => relative(out, f)).filter((f) => f !== 'sw.js');
      const isArt = (f: string): boolean => /^assets\/.*atlas|\.webp$/.test(f);
      const files = all.filter((f) => !isArt(f));
      const version = createHash('sha1').update(files.map((f) => readFileSync(join(out, f))).join('')).digest('hex').slice(0, 10);
      writeFileSync(join(out, 'sw.js'), serviceWorker(version, ['./', ...files], all.filter(isArt)));
    },
  };
}

// Relative base so the build works from any folder, e.g. GitHub Pages under /repo-name/.
export default defineConfig({ base: './', plugins: [offline()] });
