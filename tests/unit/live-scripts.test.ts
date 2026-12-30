import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';

test('every live spec is run by a script, so none can go stale unseen', () => {
  const scripts = Object.values(JSON.parse(readFileSync('package.json', 'utf8')).scripts as Record<string, string>).join('\n');
  const specs = readdirSync('tests/live').filter((f) => f.endsWith('.spec.ts'));
  expect(specs.length).toBeGreaterThan(20);
  expect(specs.filter((f) => !scripts.includes(`tests/live/${f}`))).toEqual([]);
});
