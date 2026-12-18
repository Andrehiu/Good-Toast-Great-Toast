import { describe, expect, test } from 'vitest';
import { newCustomer } from './orders';
import { CAFE_CAPS, DAY_PLAN, menuFor, planFor } from './ramp';
import { newDay, tickDay } from './day';
import { newProgress } from './shop';
import type { Review } from './types';

const stars = (n: Review['stars'], count = 20): Review[] => Array.from({ length: count }, () => ({ animal: 'bunny', stars: n, text: '', day: 1, toasts: 1, weight: 1 }));
const customers = (day: number, n = 300) => {
  const p = newProgress();
  const plan = planFor(day, p);
  return Array.from({ length: n }, (_, i) => newCustomer({ rng: i + 1 }, p, plan, i + 4));
};

describe('level ramp', () => {
  test('day 1 never orders eggs, soft bread or 2 toasts', () => {
    for (const c of customers(1)) {
      expect(c.items).toHaveLength(1);
      for (const it of c.items) {
        expect(['butter', 'jam']).toContain(it.recipe);
        expect(it.level).toBe(2);
      }
    }
  });

  test('each day adds exactly its own feature', () => {
    const p = newProgress();
    const seen = (day: number) => {
      const cs = customers(day);
      const items = cs.flatMap((c) => c.items);
      return {
        dial: new Set(items.map((i) => i.level)).has(1),
        soft: items.some((i) => i.level === 0),
        eggs: items.some((i) => i.recipe === 'sunny'),
        two: cs.some((c) => c.items.length === 2),
        rush: planFor(day, p).special === 'rush',
        riddle: planFor(day, p).riddle,
      };
    };
    const feature = (d: number) => Object.entries(seen(d)).filter(([k, v]) => v && (k === 'riddle' ? v === 1 : true)).map(([k]) => k).sort();
    expect(feature(1)).toEqual([].sort());
    expect(feature(2)).toEqual(['dial'].sort());
    expect(feature(3)).toEqual(['dial', 'soft'].sort());
    expect(feature(4)).toEqual(['dial', 'soft', 'eggs'].sort());
    expect(feature(5)).toEqual(['dial', 'soft', 'eggs', 'two'].sort());
    expect(feature(6)).toEqual(['dial', 'soft', 'eggs', 'two', 'riddle'].sort());
    expect(feature(7)).toEqual(['dial', 'soft', 'eggs', 'two', 'riddle', 'rush'].sort());
    expect(DAY_PLAN.map((r) => r.feature)).toHaveLength(7);
    for (let d = 1; d <= 7; d++) expect(planFor(d, p).feature).toBe(DAY_PLAN[d - 1]!.feature);
  });

  test('rush hour is only day 7 in the first week; day 8 is calm', () => {
    const p = newProgress();
    expect(planFor(6, p).gap).toBe(1);
    expect(planFor(7, p).gap).toBeLessThan(1);
    expect(planFor(8, p).special).toBeNull();
    expect(planFor(8, p).eggs).toBe(true);
  });

  test('eggs stay off the menu until day 4', () => {
    const p = newProgress();
    expect(menuFor(p, planFor(3, p)).map((r) => r.id)).toEqual(['butter', 'jam']);
    expect(menuFor(p, planFor(4, p)).map((r) => r.id)).toContain('sunny');
  });

  test('caps hold at day 100 with a perfect rating', () => {
    const p = { ...newProgress(), reviews: stars(5) };
    for (const day of [50, 100, 1000]) {
      const plan = planFor(day, p);
      expect(plan.p2).toBeLessThanOrEqual(CAFE_CAPS.p2);
      expect(plan.p3).toBeLessThanOrEqual(CAFE_CAPS.p3);
      expect(plan.riddle).toBeLessThanOrEqual(CAFE_CAPS.riddle);
      expect(plan.gap).toBeGreaterThanOrEqual(CAFE_CAPS.gap * 0.8 - 1e-9);
    }
    expect(planFor(100, p).p3).toBe(CAFE_CAPS.p3);
  });

  test('a better rating and more days raise the odds', () => {
    const lo = planFor(20, { ...newProgress(), reviews: stars(2) });
    const hi = planFor(20, { ...newProgress(), reviews: stars(5) });
    expect(hi.p2).toBeGreaterThan(lo.p2);
    expect(planFor(30, newProgress()).p2).toBeGreaterThan(planFor(9, newProgress()).p2);
  });

  test('every 5th day from day 10 is special with a doubled bonus', () => {
    const p = newProgress();
    expect([10, 15, 20, 25].map((d) => planFor(d, p).special)).toEqual(['rush', 'critic', 'rush', 'critic']);
    expect(planFor(15, p).bonusMult).toBe(2);
    expect(planFor(11, p).special).toBeNull();
  });

  test('a critic visits as the 4th customer of a critic day', () => {
    const p = newProgress();
    expect(newCustomer({ rng: 1 }, p, planFor(15, p), 3).animal).toBe('panda');
  });

  test('the same seed gives the same day', () => {
    const run = (): string => {
      const p = newProgress();
      p.day = 11;
      const d = newDay(p, { seed: 42 });
      const seen: string[] = [d.goal.text];
      for (let i = 0; i < 400; i++) {
        tickDay(d, p, 0.5);
        if (d.customer) seen.push(d.customer.words);
      }
      return JSON.stringify(seen);
    };
    expect(run()).toBe(run());
  });
});
