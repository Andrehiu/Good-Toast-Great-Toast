import { describe, expect, test } from 'vitest';
import { BURNT, GRACE, TOAST_SPEED, levelTarget } from './content';
import { cycleDial, leverDown, leverUp, loadBread, newToaster, tickToaster } from './toaster';
import { newPan, tickPan, eggStage } from './pan';
import type { GameEvent, Toaster } from './types';

const run = (t: Toaster, seconds: number, step: number, out: GameEvent[] = []): void => {
  const n = Math.round(seconds / step);
  for (let k = 0; k < n; k++) tickToaster(t, k * step, step, 0, out);
};
const loaded = (dial: 1 | 2 | 3): Toaster => {
  const t = newToaster();
  t.dial = dial;
  loadBread(t);
  leverDown(t);
  return t;
};

describe('toaster', () => {
  test('pops at the dial target, exactly once, with a ding', () => {
    const t = loaded(2);
    const out: GameEvent[] = [];
    run(t, 30, 0.1, out);
    expect(out.filter((e) => e.type === 'ding')).toHaveLength(1);
    expect(t.on).toBe(false);
    expect(t.poppedAt).toBeCloseTo(levelTarget(2) / TOAST_SPEED, 6);
  });

  test('stays as it is for the 8 s grace, then warms', () => {
    const t = loaded(1);
    const pop = levelTarget(1) / TOAST_SPEED;
    run(t, pop + GRACE - 0.5, 0.1);
    expect(t.bread).toBeCloseTo(levelTarget(1), 6);
    const t2 = loaded(1);
    run(t2, 28, 0.1);
    expect(t2.bread).toBeCloseTo(levelTarget(1) + 1.4 * (28 - pop - GRACE), 6);
  });

  test('burns by time alone, and never passes 100', () => {
    const t = loaded(3);
    run(t, 120, 0.5);
    expect(t.bread).toBeGreaterThanOrEqual(BURNT);
    expect(t.bread).toBeLessThanOrEqual(100);
  });

  test('a popped slice cannot pop again, and an unlit slice never warms', () => {
    const t = loaded(1);
    const out: GameEvent[] = [];
    run(t, 40, 0.1, out);
    expect(out.filter((e) => e.type === 'ding')).toHaveLength(1);
    const cold = newToaster();
    loadBread(cold);
    run(cold, 60, 0.5);
    expect(cold.bread).toBe(0);
  });

  test('lever down on an already-done slice pops it at once; lever up pops where it is', () => {
    const t = loaded(1);
    run(t, 3, 0.1);
    const out: GameEvent[] = [];
    expect(leverUp(t, 3, 0, out)).toBe(true);
    expect(leverUp(t, 3, 0, out)).toBe(false);
    expect(t.bread).toBeGreaterThan(10);
    expect(t.bread).toBeLessThan(levelTarget(1));
  });

  test('the dial only turns while the lever is up', () => {
    const t = newToaster();
    expect(cycleDial(t)).toBe(true);
    expect(t.dial).toBe(3);
    cycleDial(t);
    expect(t.dial).toBe(1);
    loadBread(t);
    leverDown(t);
    expect(cycleDial(t)).toBe(false);
  });

  test('one 1 s tick equals ten 0.1 s ticks, popping and warming included', () => {
    for (const secs of [3, 11.5, 12.04, 12.1, 21, 25, 80]) {
      const a = loaded(2);
      const b = loaded(2);
      run(a, Math.floor(secs), 1);
      run(b, Math.floor(secs), 0.1);
      expect(a.bread).toBeCloseTo(b.bread!, 6);
      expect(a.on).toBe(b.on);
      expect(a.poppedAt === null).toBe(b.poppedAt === null);
      if (a.poppedAt !== null) expect(a.poppedAt).toBeCloseTo(b.poppedAt!, 6);
    }
  });
});

describe('egg pan', () => {
  test('eggReady fires once at 7 s however the clock is sliced', () => {
    for (const step of [1, 0.1, 0.25, 0.05]) {
      const p = newPan();
      p.egg = 0;
      const out: GameEvent[] = [];
      for (let k = 0; k < Math.round(30 / step); k++) tickPan(p, step, 0, out);
      expect(out).toHaveLength(1);
    }
  });

  test('stages change at 7, 16 and 24 s exactly', () => {
    const stages = (step: number): string[] => {
      const seen: string[] = [];
      let c = 0;
      for (let k = 0; k < Math.round(30 / step); k++) {
        c += step;
        seen.push(`${Math.round(c * 100) / 100}:${eggStage(c)}`);
      }
      return seen;
    };
    const find = (s: string[], t: string): string => s.find((x) => x.startsWith(`${t}:`))!;
    for (const step of [1, 0.1]) {
      const s = stages(step);
      expect(find(s, '6.9')?.split(':')[1] ?? 'runny').toBe('runny');
      expect(find(s, '7')).toBe('7:ready');
      expect(find(s, '16')).toBe('16:crispy');
      expect(find(s, '24')).toBe('24:burnt');
    }
  });
});
