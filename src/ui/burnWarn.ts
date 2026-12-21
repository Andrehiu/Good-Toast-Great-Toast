import { BURNT, GRACE, WARM } from '../game/content';
import type { Toaster } from '../game/types';

/** Seconds until a popped slice burns, or null if it is empty, still toasting or already burnt. Read-only; no rule change. */
export function secondsToBurn(t: Toaster, now: number): number | null {
  if (t.bread === null || t.on || t.poppedAt === null || t.bread >= BURNT) return null;
  return Math.max(0, t.poppedAt + GRACE - now) + (BURNT - t.bread) / WARM;
}

/** One rising tick per second in the last 3 s before burn, once per second per toast. Remembers which seconds it already ticked. */
export class BurnWarning {
  private last = new Map<Toaster, number>();
  /** Returns how many ticks (0 or 1) to play for this toaster now. Rising pitch: 3 s left = 1, 1 s left = 3. */
  step(t: Toaster, now: number): number {
    const left = secondsToBurn(t, now);
    if (left === null || left > 3) {
      this.last.delete(t);
      return 0;
    }
    const n = Math.ceil(left);
    if (n < 1 || this.last.get(t) === n) return 0;
    this.last.set(t, n);
    return 4 - n;
  }
}
