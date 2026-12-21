// Helper cook: pure logic. The cook toasts bread onto a free plate slot, graded exactly like the player's toast.
import { COST, levelTarget } from '../../game/content';
import { newPlate } from '../../game/plate';
import { EPS, rand, type Seeded } from '../../game/rng';
import type { Day, Progress } from '../../game/types';
import { COOK_HIRE_COST, COOK_MISS, COOK_SECONDS_PER_TOAST, COOK_SKILL, COOK_WAGE } from './numbers';

export type CookStation = 'toast';
/** Saved in extras. `paidDay` is the last day number whose wage was taken, so a wage is never taken twice. */
export interface CookState {
  hired: CookStation | null;
  paidDay: number;
}
/** Per-day working state, not saved. */
export interface CookRun extends Seeded {
  /** Seconds of work stored toward the next slice. */
  work: number;
}

export const newCookState = (): CookState => ({ hired: null, paidDay: 0 });
export const newCookRun = (day: Day): CookRun => ({ rng: day.seed ^ 0x5eed, work: 0 });

export function hire(p: Progress, s: CookState, station: CookStation = 'toast'): boolean {
  if (s.hired || p.bank < COOK_HIRE_COST) return false;
  p.bank = Math.round((p.bank - COOK_HIRE_COST) * 100) / 100;
  s.hired = station;
  return true;
}

/** Advance the cook by dt seconds. Safe at any dt. Returns how many slices were made. */
export function cookTick(s: CookState, run: CookRun, day: Day, dt: number): number {
  if (!s.hired || day.over) return 0;
  run.work += dt;
  let made = 0;
  while (run.work + EPS >= COOK_SECONDS_PER_TOAST) {
    const slot = day.slots.indexOf(null);
    if (slot < 0) {
      run.work = COOK_SECONDS_PER_TOAST; // waits for a free plate, never queues extra work
      break;
    }
    const target = levelTarget(2);
    const miss = rand(run) >= COOK_SKILL ? (rand(run) < 0.5 ? -COOK_MISS : COOK_MISS) : 0;
    day.slots[slot] = newPlate(target + miss);
    day.ledger.ingredients += COST.bread;
    run.work -= COOK_SECONDS_PER_TOAST;
    made++;
  }
  return made;
}

/** Take today's wage once. Never takes more than the bank holds. Returns the amount taken. */
export function payWage(p: Progress, s: CookState, dayNumber: number): number {
  if (!s.hired || s.paidDay >= dayNumber) return 0;
  const pay = Math.min(COOK_WAGE, Math.max(0, p.bank));
  p.bank = Math.round((p.bank - pay) * 100) / 100;
  s.paidDay = dayNumber;
  return pay;
}
