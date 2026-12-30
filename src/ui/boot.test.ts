import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test, vi } from 'vitest';
import { BOOT_FAILED, bootBehind } from './boot';

const html = readFileSync('index.html', 'utf8');

/** Run the page's own inline script against a stand-in cover. */
function page(readyState = 'complete') {
  const added: { textContent: string; onclick?: () => void }[] = [];
  const cover = { textContent: 'Warming up', gone: false, append: (n: (typeof added)[number]) => void added.push(n) };
  const errors: ((e: { target: unknown }) => void)[] = [];
  const parsed: (() => void)[] = [];
  const document = {
    readyState,
    getElementById: (id: string) => (id === 'boot' && !cover.gone ? cover : null),
    createElement: () => ({ style: {}, textContent: '' }),
  };
  const timers: { fn: () => void; ms: number }[] = [];
  const reload = vi.fn();
  const window: { bootSay?: (text: string) => void } = {};
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)![1]!;
  runInNewContext(script, {
    window,
    document,
    location: { reload },
    addEventListener: (type: string, fn: never) => void (type === 'error' ? errors : parsed).push(fn),
    setTimeout: (fn: () => void, ms: number) => timers.push({ fn, ms }) - 1,
    clearTimeout: (i: number) => void (timers[i]!.fn = () => undefined),
  });
  return { added, cover, reload, window, error: (target: unknown) => errors.forEach((fn) => fn({ target })), later: () => timers.forEach((t) => t.fn()), timers,
    finishParsing: () => { document.readyState = 'complete'; parsed.forEach((fn) => fn()); } };
}

test('the cover is in the page itself, and its script runs before the game script', () => {
  expect(html).toMatch(/<div id="boot"[^>]*>[^<]+<\/div>/);
  expect(html.indexOf('<script>')).toBeGreaterThan(0);
  expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('</head>'));
  expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('<script type="module"'));
});

test('a script that fails while the page is still being read is reported once the cover exists', () => {
  const p = page('loading');
  p.error({ tagName: 'SCRIPT' });
  expect(p.added).toHaveLength(0);
  p.finishParsing();
  expect(p.cover.textContent).toBe(BOOT_FAILED);
  expect(p.added).toHaveLength(1);
});

test('a game script that never arrives leaves a message and a way to try again, not a blank page', () => {
  const p = page();
  p.error({ tagName: 'IMG' });
  expect(p.added).toHaveLength(0);
  p.error({ tagName: 'SCRIPT' });
  expect(p.cover.textContent).toBe(BOOT_FAILED);
  expect(p.added[0]!.textContent).toBe('Try again');
  p.later(); // twelve seconds on, the reason still stands
  expect(p.cover.textContent).toBe(BOOT_FAILED);
  p.added[0]!.onclick!();
  expect(p.reload).toHaveBeenCalledOnce();
});

test('a slow load says so after 12 seconds, but not once the game is open', () => {
  const slow = page();
  expect(slow.timers.map((t) => t.ms)).toEqual([12_000]);
  slow.later();
  expect(slow.cover.textContent).toMatch(/still loading/i);
  expect(slow.added).toHaveLength(1);
  const open = page();
  open.cover.gone = true;
  open.later();
  expect(open.added).toHaveLength(0);
});

test('the cover goes once the game is ready, and stays with the reason when it is not', async () => {
  const cover = { remove: vi.fn() };
  const say = vi.fn();
  expect(await bootBehind(cover, async () => undefined, say)).toBe(true);
  expect(cover.remove).toHaveBeenCalledOnce();
  expect(say).not.toHaveBeenCalled();

  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const stuck = { remove: vi.fn() };
  expect(await bootBehind(stuck, () => Promise.reject(new Error('art did not load')), say)).toBe(false);
  expect(stuck.remove).not.toHaveBeenCalled();
  expect(say).toHaveBeenCalledWith(BOOT_FAILED);
  log.mockRestore();
});

test('the game starts behind the cover', () => {
  // main.ts needs a real page to run, so check its wiring in the source.
  const main = readFileSync('src/main.ts', 'utf8');
  expect(main).toContain("bootBehind(document.getElementById('boot'), boot,");
  expect(main).not.toMatch(/void boot\(\)/);
});
