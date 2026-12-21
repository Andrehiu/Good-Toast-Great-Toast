import type { Grade, Toaster } from '../game/types';

const semitones = (n: number): number => 2 ** (n / 12);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Ding pitch rewards the skill of stopping: pale toast dings at 1x, dark toast about 4 semitones up. Doneness 35 (pale) to 70 (dark). */
export function dingPitch(doneness: number): number {
  return semitones(4 * clamp((doneness - 35) / 35, 0, 1));
}

/** Doneness of the slice(s) that just popped together, or 0 when nothing is loaded. */
export function poppedDoneness(toasters: readonly Toaster[]): number {
  const loaded = toasters.filter((t) => t.bread !== null && !t.on && t.poppedAt !== null).map((t) => t.bread!);
  return loaded.length ? Math.min(...loaded) : 0;
}

export const MAX_STREAK_STEPS = 5;
/** Off and Burnt break the streak. */
export const breaksStreak = (g: Grade): boolean => g === 'Off' || g === 'Burnt';

/** Serve streak: the first good serve plays the coin as recorded, each further one lifts it a semitone, up to +5. A bad grade resets it. */
export class Streak {
  private n = 0;
  /** Record a serve; returns the coin pitch multiplier for it. */
  serve(grade: Grade): number {
    this.n = breaksStreak(grade) ? 0 : this.n + 1;
    return semitones(Math.min(MAX_STREAK_STEPS, Math.max(0, this.n - 1)));
  }
  reset(): void {
    this.n = 0;
  }
}

export const streak = new Streak();
