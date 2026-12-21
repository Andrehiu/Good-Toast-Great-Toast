import { describe, expect, it } from 'vitest';
import { newDay, onNewCustomer, tickDay } from '../../game/day';
import { newProgress } from '../../game/shop';
import type { Day } from '../../game/types';
import { SEASON_DAYS } from './numbers';
import { offerVisitor, seasonForDay } from './seasons';

const run = (hooked: boolean, dayNumber: number, seed: number) => {
  const p = newProgress();
  p.day = dayNumber - 1;
  const d: Day = newDay(p, { seed });
  const seen: Array<string | undefined> = [];
  if (hooked) onNewCustomer((c, day, _p, i) => { offerVisitor(c, day.number, i); });
  for (let i = 0; i < 1500; i++) {
    tickDay(d, p, 0.2);
    if (d.customer && !seen.includes(d.customer.visitor)) seen.push(d.customer.visitor);
  }
  return { d, seen };
};

describe('season visitor', () => {
  it('tags only the first customer, with no rng use', () => {
    const a: { visitor?: string } = {};
    expect(offerVisitor(a, 1, 0)).toBe(true);
    expect(a.visitor).toBe(seasonForDay(1).visitorId);
    const b: { visitor?: string } = {};
    expect(offerVisitor(b, 1, 1)).toBe(false);
    expect(b.visitor).toBeUndefined();
  });
  it('gives no visitor in a season without one', () => {
    const lastSeasonDay = 8 * SEASON_DAYS;
    const c: { visitor?: string } = {};
    expect(offerVisitor(c, lastSeasonDay, 0)).toBe(false);
  });
  it('hook off: no customer is tagged; hook on: exactly one per day and the rest of the queue is identical', () => {
    const off = run(false, 2, 7);
    expect(off.seen.every((v) => v === undefined)).toBe(true);
    const on = run(true, 2, 7);
    expect(on.seen.filter((v) => v !== undefined)).toEqual([seasonForDay(2).visitorId]);
    expect(on.d.customersToday).toBe(off.d.customersToday);
    expect(on.d.rng).toBe(off.d.rng);
  });
});
