// The level ramp: a hand-tuned first week, one new thing a day, then a café level that raises odds and speed, each capped.
import { pick } from './rng';
import { rating } from './reviews';
import { menu } from './shop';
import type { Progress, Recipe, RecipeId } from './types';

export type Special = 'rush' | 'critic';

export interface Plan {
  day: number;
  /** Chance an order is 2 toasts / 3 toasts. */
  p2: number;
  p3: number;
  /** false: orders are golden only. */
  dial: boolean;
  /** Chance an item is plain soft bread. */
  soft: number;
  eggs: boolean;
  /** 0 plain hints, 1 any hint, 2 the subtle hints only. */
  riddle: 0 | 1 | 2;
  /** Multiplies the pause between customers; below 1 is faster. */
  gap: number;
  special: Special | null;
  /** Goal bonus multiplier; 2 on special days. */
  bonusMult: number;
  /** What is new today, shown in the day intro and logged by the bot test. */
  feature: string | null;
}

type Patch = Partial<Omit<Plan, 'day'>>;

const BASE: Omit<Plan, 'day'> = { p2: 0, p3: 0, dial: false, soft: 0, eggs: false, riddle: 0, gap: 1, special: null, bonusMult: 1, feature: null };

/** Each row adds exactly its own feature to the day before. */
export const DAY_PLAN: readonly Patch[] = [
  { feature: 'Butter and jam toast, golden only' },
  { dial: true, feature: 'Dial levels: light, golden, extra' },
  { soft: 0.2, feature: 'Soft bread orders' },
  { eggs: true, feature: 'Eggs: Sunny toast' },
  { p2: 0.25, feature: '2-toast orders' },
  { riddle: 1, feature: 'Harder riddles' },
  { special: 'rush', gap: 0.6, bonusMult: 2, feature: 'Rush hour' },
];

export const CAFE_CAPS = { p2: 0.45, p3: 0.12, riddle: 2, gap: 0.6 } as const;
const FIRST_FREE_DAY = DAY_PLAN.length + 1;

/** Café level from days played and star rating (0 to 5 stars, null before any review). */
export const cafeLevel = (day: number, progress: Progress): number => {
  const stars = rating(progress.reviews) ?? 3;
  return Math.max(0, Math.floor((day - FIRST_FREE_DAY) / 2) + Math.round(stars - 3));
};

export function planFor(day: number, progress: Progress): Plan {
  const plan: Plan = { day, ...BASE };
  DAY_PLAN.slice(0, Math.min(day, DAY_PLAN.length)).forEach((row, i) => {
    // Rush hour belongs to its own day; later rows keep only what lasts.
    const { special, gap, bonusMult, feature, ...rest } = row;
    Object.assign(plan, rest);
    if (i === day - 1) Object.assign(plan, { special: special ?? null, gap: gap ?? 1, bonusMult: bonusMult ?? 1, feature: feature ?? null });
  });
  if (day >= FIRST_FREE_DAY) {
    const L = cafeLevel(day, progress);
    plan.p2 = Math.min(CAFE_CAPS.p2, 0.25 + 0.03 * L);
    plan.p3 = Math.min(CAFE_CAPS.p3, 0.02 * L);
    plan.riddle = Math.min(CAFE_CAPS.riddle, 1 + Math.floor(L / 4)) as Plan['riddle'];
    plan.gap = Math.max(CAFE_CAPS.gap, 1 - 0.03 * L);
    if (day % 5 === 0) {
      plan.special = day % 10 === 0 ? 'rush' : 'critic';
      plan.bonusMult = 2;
      if (plan.special === 'rush') plan.gap = Math.max(CAFE_CAPS.gap * 0.8, plan.gap * 0.6);
      plan.feature = plan.special === 'rush' ? 'Rush hour' : 'A critic visits';
    }
  }
  return plan;
}

export const menuFor = (progress: Progress, plan: Plan): Recipe[] =>
  menu(progress).filter((r) => plan.eggs || !(r.tops as readonly string[]).includes('egg'));

/** The daily special pays this much more. */
export const SPECIAL_BONUS = 0.5;

/** One recipe a day, chosen from today's menu by the day number alone, so the same day and menu always give the same board. */
export const specialFor = (day: number, available: readonly Recipe[]): RecipeId => pick({ rng: Math.imul(day, 0x9e3779b1) }, available).id;
