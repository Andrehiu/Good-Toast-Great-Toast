// Every finished customer leaves stars and a line. The last 20 reviews set the café rating; the rating brings regulars.
import { MEH, MIN_REVIEWS_FOR_REGULARS, PRAISE, RATING_WINDOW, REGULARS, REVIEWS_KEPT, GRIPES } from './content';
import { pick, type Seeded } from './rng';
import type { Customer, Issue, RegularId, Review } from './types';

export function rating(reviews: readonly Review[]): number | null {
  const recent = reviews.slice(0, RATING_WINDOW);
  if (!recent.length) return null;
  const weight = recent.reduce((a, r) => a + r.weight, 0);
  return recent.reduce((a, r) => a + r.stars * r.weight, 0) / weight;
}

export const ratingText = (v: number | null): string => (v === null ? '★ –' : `★ ${v.toFixed(1)}`);

/** The next regular the café has earned, one at most. */
export function earnedRegular(reviews: readonly Review[], met: readonly RegularId[]): RegularId | null {
  if (reviews.length < MIN_REVIEWS_FOR_REGULARS) return null;
  const r = rating(reviews);
  if (r === null) return null;
  return REGULARS.find((g) => r >= g.need && !met.includes(g.id))?.id ?? null;
}

export const starsFor = (mean: number): Review['stars'] => (mean >= 1.4 ? 5 : mean >= 1.15 ? 4 : mean >= 0.9 ? 3 : mean >= 0.7 ? 2 : 1);

export function writeReview(rng: Seeded, c: Customer, mean: number, day: number): Review {
  const stars = starsFor(mean);
  const issues = [...new Set<Issue>(c.issues)];
  const text =
    stars === 5 ? pick(rng, PRAISE) : issues.length ? (stars >= 4 ? 'Lovely, but: ' : '') + GRIPES[pick(rng, issues)] : pick(rng, MEH);
  return { animal: c.animal, stars, text, day, toasts: c.items.length, weight: c.regular === 'panda' ? 2 : 1 };
}

export const keepRecent = (reviews: Review[]): Review[] => reviews.slice(0, REVIEWS_KEPT);
