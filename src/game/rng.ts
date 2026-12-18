// Seeded random numbers (mulberry32). The state lives on the object that owns it, so a seed replays the same day.

export interface Seeded {
  rng: number;
}

export function rand(s: Seeded): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function pick<T>(s: Seeded, list: readonly T[]): T {
  return list[Math.floor(rand(s) * list.length)]!;
}

export function between(s: Seeded, lo: number, hi: number): number {
  return lo + Math.floor(rand(s) * (hi - lo + 1));
}

/** Float noise allowed when a sum of small ticks is compared with a threshold. */
export const EPS = 1e-9;
