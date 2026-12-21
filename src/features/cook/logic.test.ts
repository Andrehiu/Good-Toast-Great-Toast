import { describe, expect, it } from 'vitest';
import { newDay, tickDay } from '../../game/day';
import { newProgress } from '../../game/shop';
import { grade } from '../../game/grade';
import { levelTarget } from '../../game/content';
import { COOK_HIRE_COST, COOK_SECONDS_PER_TOAST, COOK_SKILL, COOK_WAGE } from './numbers';
import { cookTick, hire, newCookRun, newCookState, payWage } from './logic';
import { FLAGS } from '../flags';

const setup = () => {
  const p = newProgress();
  p.bank = 100;
  const day = newDay(p, { seed: 7 });
  return { p, day, s: newCookState(), run: newCookRun(day) };
};

describe('helper cook', () => {
  it('flag is off by default', () => expect(FLAGS.helperCook).toBe(false));

  it('no cook: no effect, no wage', () => {
    const { p, day, s, run } = setup();
    expect(cookTick(s, run, day, 100)).toBe(0);
    expect(day.slots.every((x) => x === null)).toBe(true);
    expect(payWage(p, s, day.number)).toBe(0);
    expect(p.bank).toBe(100);
  });

  it('hire costs once and needs the money', () => {
    const { p, s } = setup();
    p.bank = COOK_HIRE_COST - 1;
    expect(hire(p, s)).toBe(false);
    p.bank = 50;
    expect(hire(p, s)).toBe(true);
    expect(p.bank).toBe(50 - COOK_HIRE_COST);
    expect(hire(p, s)).toBe(false);
  });

  it('makes N slices in T seconds, same at any dt', () => {
    const counts = [1, 0.1, 0.5].map((dt) => {
      const { day, s, run } = setup();
      s.hired = 'toast';
      let n = 0;
      for (let t = 0; t < COOK_SECONDS_PER_TOAST * 2.5 - 1e-6; t += dt) n += cookTick(s, run, day, dt);
      return n;
    });
    expect(counts).toEqual([2, 2, 2]);
  });

  it('toast is graded like the player: perfect at the skill rate, never burnt', () => {
    const { day, s, run } = setup();
    s.hired = 'toast';
    let perfect = 0;
    const total = 300;
    for (let i = 0; i < total; i++) {
      day.slots.fill(null);
      cookTick(s, run, day, COOK_SECONDS_PER_TOAST);
      const g = grade(day.slots[0]!.doneness, levelTarget(2)).grade;
      expect(['Perfect', 'Okay']).toContain(g);
      if (g === 'Perfect') perfect++;
    }
    expect(Math.abs(perfect / total - COOK_SKILL)).toBeLessThan(0.1);
  });

  it('waits when all plates are full and charges bread', () => {
    const { day, s, run } = setup();
    s.hired = 'toast';
    cookTick(s, run, day, COOK_SECONDS_PER_TOAST * 10);
    expect(day.slots.filter(Boolean).length).toBe(day.slots.length);
    expect(day.ledger.ingredients).toBeCloseTo(0.5 * day.slots.length);
  });

  it('wage is taken once a day', () => {
    const { p, day, s } = setup();
    s.hired = 'toast';
    expect(payWage(p, s, day.number)).toBe(COOK_WAGE);
    expect(payWage(p, s, day.number)).toBe(0);
    expect(p.bank).toBe(100 - COOK_WAGE);
    expect(payWage(p, s, day.number + 1)).toBe(COOK_WAGE);
  });

  it('a full day with the cook on finishes', () => {
    const { p, day, s, run } = setup();
    s.hired = 'toast';
    for (let i = 0; i < 5000 && !day.over; i++) {
      tickDay(day, p, 0.1);
      cookTick(s, run, day, 0.1);
    }
    expect(day.over).toBe(true);
  });
});
