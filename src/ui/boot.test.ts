import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { SLOW_MS, bootBehind } from './boot';

function fixture() {
  const cover = { textContent: 'Warming up' as string | null, append: vi.fn(), remove: vi.fn() };
  let slow: (() => void) | undefined;
  const cancel = vi.fn();
  const deps = {
    retry: () => 'retry-button',
    after: vi.fn((_ms: number, fn: () => void) => {
      slow = fn;
      return cancel;
    }),
  };
  return { cover, deps, cancel, slow: () => slow!() };
}

test('the cover goes once the game is ready', async () => {
  const f = fixture();
  expect(await bootBehind(f.cover, async () => undefined, f.deps)).toBe(true);
  expect(f.cover.remove).toHaveBeenCalledOnce();
  expect(f.cover.append).not.toHaveBeenCalled();
  expect(f.cancel).toHaveBeenCalledOnce();
});

test('art that fails to load leaves a message and a way to try again, not a blank page', async () => {
  const f = fixture();
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  expect(await bootBehind(f.cover, () => Promise.reject(new Error('offline')), f.deps)).toBe(false);
  expect(f.cover.textContent).toMatch(/could not open.*try again/i);
  expect(f.cover.append).toHaveBeenCalledWith('retry-button');
  expect(f.cover.remove).not.toHaveBeenCalled();
  expect(log).toHaveBeenCalled();
  log.mockRestore();
});

test('a slow load says so, then the game still opens by itself', async () => {
  const f = fixture();
  let ready = (): void => undefined;
  const boot = bootBehind(f.cover, () => new Promise((done) => (ready = () => done())), f.deps);
  expect(f.deps.after).toHaveBeenCalledWith(SLOW_MS, expect.any(Function));
  f.slow();
  expect(f.cover.textContent).toMatch(/still loading/i);
  expect(f.cover.append).toHaveBeenCalledWith('retry-button');
  ready();
  expect(await boot).toBe(true);
  expect(f.cover.remove).toHaveBeenCalledOnce();
});

test('the cover is in the page itself, so it shows before any script arrives', () => {
  const html = readFileSync('index.html', 'utf8');
  expect(html).toMatch(/<div id="boot"[^>]*>[^<]+<\/div>/);
  expect(html.indexOf('id="boot"')).toBeLessThan(html.indexOf('<script'));
});
