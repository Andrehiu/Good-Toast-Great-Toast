import { EGG_BURNT } from '../game/content';

/** Sizzle loudness for the most-cooked egg: 0.15 raw, rising to 0.45 at the burn point. */
export function sizzleVolume(cooked: number): number {
  return 0.15 + 0.3 * Math.min(1, Math.max(0, cooked / EGG_BURNT));
}
