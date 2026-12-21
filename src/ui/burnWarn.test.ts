import { describe, expect, it } from 'vitest';
import { BURNT, GRACE, WARM } from '../game/content';
import type { Toaster } from '../game/types';
import { BurnWarning, secondsToBurn } from './burnWarn';

const popped = (bread: number, at = 0): Toaster => ({ bread, on: false, dial: 2, poppedAt: at });
const t0 = GRACE + (BURNT - 60) / WARM; // moment a toast popped at 60 burns, if left alone

describe('burn warning', () => {
  it('is silent while toasting, empty, or already burnt', () => {
    expect(secondsToBurn({ bread: 50, on: true, dial: 2, poppedAt: null }, 0)).toBeNull();
    expect(secondsToBurn({ bread: null, on: false, dial: 2, poppedAt: null }, 0)).toBeNull();
    expect(secondsToBurn(popped(95), 20)).toBeNull();
  });
  it('ticks once at 3, 2 and 1 s left with rising pitch steps, then never again', () => {
    const w = new BurnWarning();
    const t = popped(60);
    const out: number[] = [];
    for (let now = 0; now < t0 + 2; now += 0.1) {
      t.bread = Math.min(BURNT - 0.001, 60 + WARM * Math.max(0, now - GRACE));
      out.push(w.step(t, now));
    }
    expect(out.filter(Boolean)).toEqual([1, 2, 3]);
  });
  it('stays quiet when the toast is served (emptied) mid-warning', () => {
    const w = new BurnWarning();
    const t = popped(60);
    t.bread = 60 + WARM * (t0 - GRACE - 2.5);
    expect(w.step(t, t0 - 2.5)).toBe(1);
    t.bread = null;
    expect(w.step(t, t0 - 1.5)).toBe(0);
  });
});
