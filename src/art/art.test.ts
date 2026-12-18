import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { SPRITE_NAMES, sprites } from './index';

const dir = join(__dirname, 'sprites');
const onDisk = readdirSync(dir).filter((f) => f.endsWith('.svg'));

test('every named sprite has a file and every file has a name', () => {
  expect(onDisk.map((f) => f.slice(0, -4)).sort()).toEqual([...SPRITE_NAMES].sort());
  for (const n of SPRITE_NAMES) expect(sprites[n]).toBeTruthy();
});

test('all sprites together weigh under 150 KB', () => {
  const bytes = onDisk.reduce((sum, f) => sum + statSync(join(dir, f)).size, 0);
  expect(bytes).toBeLessThan(150 * 1024);
});

test('bread-shape takes its colour from code', async () => {
  const { readFileSync } = await import('node:fs');
  expect(readFileSync(join(dir, 'bread-shape.svg'), 'utf8')).toContain('fill="currentColor"');
});
