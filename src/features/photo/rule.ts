// When the café offers a keepsake photo. Pure logic: no screen, no storage.
import { GREAT_DAY_AVG_STARS, GREAT_DAY_MIN_REVIEWS } from './numbers';

export interface DaySummary {
  /** Stars of the reviews written today. */
  stars: readonly number[];
  /** True when a new regular joined today. */
  newRegular: boolean;
}

export function greatDay(stars: readonly number[]): boolean {
  if (stars.length < GREAT_DAY_MIN_REVIEWS) return false;
  return stars.reduce((a, s) => a + s, 0) / stars.length >= GREAT_DAY_AVG_STARS;
}

/** A great day, or a new regular. */
export const photoWorthy = (s: DaySummary): boolean => s.newRegular || greatDay(s.stars);

/** Offer at most once per day: `lastOfferedDay` is the number of the last day that got an offer. */
export const shouldOffer = (s: DaySummary, dayNumber: number, lastOfferedDay: number | null): boolean =>
  lastOfferedDay !== dayNumber && photoWorthy(s);
