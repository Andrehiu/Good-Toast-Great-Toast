import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ctx } from '../features/registry';
import { newDay, tickDay } from '../game/day';
import { SAVE_KEY } from '../game/save';
import { newProgress } from '../game/shop';
import type { Review } from '../game/types';
import { loadProgress, persistTips, saveProgress, seenTips } from './persist';
import { ui } from './state';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  seenTips.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
});
afterEach(() => {
  vi.unstubAllGlobals();
  ui.day = null;
  ui.progress = newProgress();
});

const review = (): Review => ({ animal: 'bunny', stars: 5, text: '', day: 1, toasts: 1, weight: 1 });

function openDayFour(): void {
  ui.progress = { ...newProgress(), day: 3, bank: 21.5, reviews: Array.from({ length: 6 }, review) };
  saveProgress(ui.progress);
  ui.day = newDay(ui.progress, { seed: 7, length: 60 });
}

test('a Waffle tap mid-day keeps the tap but does not bank the unfinished day', () => {
  openDayFour();
  expect(ui.day!.newRegular).toBe('fox');
  ctx.setExtras('cat', { taps: 1 });

  const back = loadProgress();
  expect(back.day).toBe(3);
  expect(back.regulars).toEqual([]);
  expect(back.bank).toBe(21.5);
  expect(back.extras).toEqual({ cat: { taps: 1 } });
  // the running day itself is untouched
  expect(ui.progress.day).toBe(4);
  expect(ui.progress.regulars).toEqual(['fox']);
});

test('a tip learned after a mid-day save still leaves the day unbanked', () => {
  openDayFour();
  ctx.setExtras('cat', { taps: 1 });
  seenTips.add('bread');
  persistTips();
  expect(loadProgress().day).toBe(3);
  expect(JSON.parse(store.get(SAVE_KEY)!).tips).toEqual(['bread']);
});

test('closing time banks the day, its regular and everything saved on the way', () => {
  openDayFour();
  ctx.setExtras('cat', { taps: 2 });
  while (!ui.day!.over) tickDay(ui.day!, ui.progress, 1);
  saveProgress(ui.progress);
  expect(loadProgress()).toMatchObject({ day: 4, regulars: ['fox'], extras: { cat: { taps: 2 } } });
});
