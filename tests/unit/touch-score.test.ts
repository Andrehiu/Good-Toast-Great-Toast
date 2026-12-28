import { expect, test } from 'vitest';
import type { TouchGesture, TouchRecording } from '../../src/ui/touchLog';
import { attempts, moveOf, read, score, table } from '../touch/score';

const box = (x: number, y: number) => ({ x, y, width: 100, height: 50 });
const g = (t: number, over: Partial<TouchGesture>): TouchGesture => ({
  t, did: 'drag:bread', from: 'bin', to: null, tool: null, end: 'pointerup', out: 'ok', path: [[0, 10, 10], [200, 300, 100]], show: 20, wait: [1, 1], work: [1, 1, 1, 1],
  gap: 17, seats: [-1, -1], day: {}, ...over,
});
const rec = (gestures: TouchGesture[]): TouchRecording => ({
  v: 1, device: { dpr: 3, app: false, agent: '' }, progress: { day: 1, owned: [] }, gestures, dropped: 0,
  layouts: [{ t: 0, w: 844, h: 390, view: 844, hatch: 110, seats: [box(0, 0), box(200, 0)], boxes: { slot0: box(320, 100) } }],
  frames: { count: 100, typical: 16.7, p95: 17, worst: 30 },
});

test('a retry of the same move is one thing wanted, not first-try, and says how far the miss was', () => {
  const [bread] = score(rec([g(0, { out: 'refused', say: 'Drop onto a plate spot or toaster' }), g(1500, { to: 'slice0' }), g(9000, { to: 'slot0' })]));
  expect(bread).toMatchObject({ move: 'carry bread', wanted: 2, first: 1, refused: 1, missBy: [20] });
});

test('another move in between does not split a retry; a long pause does', () => {
  const tries = [g(0, { out: 'nothing' }), g(1000, { did: 'tap', from: 'dial0' }), g(2000, {}), g(20_000, { out: 'nothing' }), g(30_000, {})];
  expect(attempts(tries).map((a) => a.length)).toEqual([2, 1, 1, 1]);
});

test('spreading that needs a second stroke is not a first try', () => {
  const [spread] = score(rec([g(0, { did: 'rub', from: 'slice0', out: 'part' }), g(1200, { did: 'rub', from: 'slice0' })]));
  expect(spread).toMatchObject({ move: 'spread', wanted: 1, first: 0, silent: 0 });
});

test('names the moves a player makes, and skips touches that are not cooking', () => {
  const still: TouchGesture['path'] = [[0, 50, 50], [300, 53, 52]];
  expect(moveOf(g(0, { path: still }))).toBe('tap bread');
  expect(moveOf(g(0, { did: 'none' }))).toBe('second finger');
  expect(moveOf(g(0, { did: 'tap', from: 'slice1', tool: { kind: 'spread', name: 'avocado' } }))).toBe('smash');
  expect(moveOf(g(0, { did: 'pan', from: null }))).toBeNull();
  expect(moveOf(g(0, { did: 'tap', from: 'top bar' }))).toBeNull();
});

test('the worst move is listed first, and a wrong file is refused', () => {
  const r = rec([g(0, { did: 'lever', from: 'lever0', out: 'refused' }), g(100, { to: 'slot0' })]);
  expect(table(r).split('\n')[1]).toMatch(/^lever\s+1\s+0%/);
  expect(read(JSON.stringify(r))).toEqual(r);
  expect(() => read('{"v":2}')).toThrow(/not a Good Toast touch recording/);
});
