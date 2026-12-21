// Waffle's mood as a small pure state machine: nap -> ears -> purr -> nap. No DOM, no game state.
import { EARS_WINDOW, PURR_SECONDS } from './numbers';

export type Phase = 'nap' | 'ears' | 'purr';
export interface Cat {
  phase: Phase;
  /** Seconds left in the current phase (0 while napping). */
  left: number;
  /** Lifetime taps, saved in extras. */
  taps: number;
}

export const newCat = (taps = 0): Cat => ({ phase: 'nap', left: 0, taps });

/** A tap on Waffle. Returns true when it started a purr. */
export function tap(c: Cat): boolean {
  c.taps += 1;
  if (c.phase === 'nap') {
    c.phase = 'ears';
    c.left = EARS_WINDOW;
    return false;
  }
  if (c.phase === 'ears') {
    c.phase = 'purr';
    c.left = PURR_SECONDS;
    return true;
  }
  return false;
}

export function tick(c: Cat, dt: number): void {
  if (c.phase === 'nap') return;
  c.left -= dt;
  if (c.left <= 0) {
    c.phase = 'nap';
    c.left = 0;
  }
}
