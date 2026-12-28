import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import type { TouchPoint, TouchRecording } from '../../src/ui/touchLog';
import { PHONE, freshDay, log, open, replay, screen, send, tapWithOtherFinger, touch, ui, where } from '../touch/replay';
import { read, table } from '../touch/score';

const mid = (name: string): [number, number] => {
  const b = where(name)!;
  return [b.x + b.width / 2, b.y + b.height / 2];
};
/** A thumb going from a to b: a short hold, then `ms` of movement. */
const path = (a: readonly [number, number], b: readonly [number, number], ms = 300): TouchPoint[] =>
  [[0, ...a], ...Array.from({ length: 10 }, (_, i): TouchPoint => [40 + (ms * i) / 9, a[0] + ((b[0] - a[0]) * i) / 9, a[1] + ((b[1] - a[1]) * i) / 9]), [ms + 60, ...b]];
const still = (p: readonly [number, number], ms = 90): TouchPoint[] => [[0, ...p], [ms, ...p]];
const last = () => log.data().gestures.at(-1)!;

/** A short scripted stretch of cooking with one of each outcome. */
function cook(): TouchRecording {
  screen(PHONE);
  open(freshDay());
  touch(still(mid('bin'))); // sends a slice to the toaster
  touch(path(mid('bin'), mid('slot0'))); // a soft slice on a plate
  touch(path(mid('bin'), mid('carton'))); // nowhere to put it
  touch(path(mid('bin'), mid('slot1')), 'pointercancel'); // the phone took the touch away
  touch(still(mid('dial0')));
  touch(still(mid('tub:butter')));
  const s = where('slice0')!;
  const zigzag: TouchPoint[] = [[0, s.x + 6, s.y + 6]];
  for (let row = 0; row < 6; row++) for (let i = 0; i <= 6; i++) zigzag.push([20 + zigzag.length * 8, s.x + s.width * (row % 2 ? 1 - i / 6 : i / 6), s.y + s.height * (.08 + .17 * row), ...(i % 2 ? [1] as const : [])] as TouchPoint);
  zigzag.push([500, s.x + s.width, s.y + s.height * .95]);
  touch(zigzag);
  touch(still(mid('knife')));
  touch(path([s.x - 10, s.y + 30], [s.x + 12, s.y + 30])); // too short a cut
  touch(path([s.x - 10, s.y + 30], [s.x + s.width + 10, s.y + 30]));
  touch(path(mid('lever0'), [mid('lever0')[0], mid('lever0')[1] + 40]));
  touch(path(mid('plate0'), mid('cust0')));
  return log.data();
}

test('the recorder writes down what the game did with each touch', () => {
  const rec = cook();
  expect(rec.gestures.map((g) => [g.did, g.from, g.out])).toEqual([
    ['drag:bread', 'bin', 'ok'], ['drag:bread', 'bin', 'ok'], ['drag:bread', 'bin', 'refused'], ['drag:bread', 'bin', 'cancelled'],
    ['tap', 'dial0', 'ok'], ['tap', 'tub:butter', 'ok'], ['rub', 'slice0', 'ok'], ['tap', 'knife', 'ok'],
    ['cut', 'plate0', 'refused'], ['cut', 'plate0', 'ok'], ['lever', 'lever0', 'ok'], ['drag:plate', 'slice0', 'ok'],
  ]);
  expect(rec.gestures[2]!.say).toBe('Drop onto a plate spot or toaster');
  expect(rec.gestures[3]!.end).toBe('pointercancel');
  // The bread shows under the finger at once; the lever shows nothing until the finger lifts.
  expect(rec.gestures[1]!.show).toBe(0);
  expect(rec.gestures[10]!.show).toBeGreaterThanOrEqual(300);
  expect(rec.layouts).toHaveLength(1);
});

test('a recording survives being copied as text, and replays to the same outcomes in the same places', () => {
  const rec = read(JSON.stringify(cook()));
  const { changed, drift, now } = replay(rec);
  expect(changed.map((c) => [c.n, c.was.out, c.is.out])).toEqual([]);
  expect(drift).toBeLessThan(.2);
  expect(table(now)).toBe(table(rec));
});

test('the replay notices when the game answers a touch differently', () => {
  const rec = cook();
  // Pretend an older game had taken the drop on the egg carton.
  rec.gestures[2] = { ...rec.gestures[2]!, out: 'ok' };
  expect(replay(rec).changed).toMatchObject([{ n: 2, was: { out: 'ok' }, is: { out: 'refused' } }]);
});

test('every way a touch can be taken away is named', () => {
  for (const end of ['pointercancel', 'blur', 'resize', 'visibilitychange']) {
    if (end === 'visibilitychange') Object.assign(document, { hidden: true });
    screen(PHONE);
    open(freshDay());
    touch(path(mid('bin'), mid('slot0')), end);
    Object.assign(document, { hidden: false });
    expect(last(), end).toMatchObject({ end, out: 'cancelled' });
  }
});

test('a second finger is recorded as ignored, and the first carries on', () => {
  screen(PHONE);
  open(freshDay());
  const start = performance.now() + 50;
  send('pointerdown', start, mid('bin'));
  tapWithOtherFinger(...mid('dial0'));
  send('pointermove', start + 200, mid('slot0'));
  send('pointerup', start + 260, mid('slot0'));
  expect(log.data().gestures.map((g) => [g.did, g.out])).toEqual([['drag:bread', 'ok'], ['none', 'ignored']]);
  expect(ui.day!.slots[0]).not.toBeNull();
});

// The owner's own recordings are his data: they stay out of the repository (.gitignore) and are read only where they were put.
const folder = 'tests/touch/recordings';
const files = existsSync(folder) ? readdirSync(folder).filter((f) => /\.(txt|json)$/.test(f)) : [];
test.each(files)('recording %s: score on the phone, and with today\'s code', (file) => {
  const rec = read(readFileSync(join(folder, file), 'utf8'));
  const { now, changed, drift } = replay(rec);
  console.log(`${file}\n\nas played\n${table(rec)}\n\nwith today's code (ms: waits built into the game, without the phone's own delay)\n${table(now)}\n\n${changed.map((c) => `touch ${c.n} at ${(c.was.t / 1000).toFixed(1)} s: ${c.was.did} ${c.was.out} -> ${c.is.out}`).join('\n') || 'no touch changed'}`);
  expect(drift).toBeLessThan(1);
});
