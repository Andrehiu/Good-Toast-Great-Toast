// A business day: customers arrive one at a time, timers run, the day closes when the clock is up and the counter is clear.
import { COST, GOALS, GOAL_BONUS, REPLIES, TRAY_MAX, TOASTER_COUNT, SLOT_COUNT, DAY_SECONDS } from './content';
import { newCustomer } from './orders';
import { menuFor, planFor, specialFor } from './ramp';
import { newPan, tickPan } from './pan';
import { EPS, between, pick, rand } from './rng';
import { earnedRegular, keepRecent } from './reviews';
import { dayLength, panCount } from './shop';
import { newToaster, tickToaster } from './toaster';
import type { Day, Goal, Mood, Progress } from './types';

export interface DayOptions {
  seed: number;
  /** Base length in seconds before "longer hours"; defaults to the full 180 s day. */
  length?: number;
}

export function newDay(progress: Progress, { seed, length = DAY_SECONDS }: DayOptions): Day {
  progress.day += 1;
  const len = dayLength(progress, length);
  const plan = planFor(progress.day, progress);
  const day: Day = {
    number: progress.day, t: 0, length: len, seed, rng: seed | 0,
    goal: { kind: 'served', n: 0, text: '' }, newRegular: null, plan, special: specialFor(progress.day, menuFor(progress, plan)),
    toasters: Array.from({ length: TOASTER_COUNT }, newToaster),
    pans: Array.from({ length: panCount(progress) }, newPan),
    slots: Array.from({ length: SLOT_COUNT }, () => null),
    tray: [], customer: null, nextCustomerAt: 1, customersToday: 0,
    ledger: { prices: 0, tips: 0, ingredients: 0, served: 0, plates: 0, perfect: 0, binned: 0, special: 0 },
    reviews: [], events: [], over: false, result: null,
  };
  const g = plan.special === 'rush' ? GOALS[1]! : plan.special === 'critic' ? GOALS[0]! : pick(day, GOALS);
  const n = between(day, g.n[len >= DAY_SECONDS ? 1 : 0], g.n[len >= DAY_SECONDS ? 1 : 0]);
  day.goal = { kind: g.kind, n, text: g.text(n) } satisfies Goal;
  // At most one new regular a day, so each arrival gets its moment.
  const fresh = earnedRegular(progress.reviews, progress.regulars);
  if (fresh) {
    progress.regulars.push(fresh);
    day.newRegular = fresh;
  }
  return day;
}

export const charge = (day: Day, what: keyof typeof COST): void => {
  day.ledger.ingredients += COST[what];
};

export const patience = (day: Day): number => {
  const c = day.customer;
  return !c || c.since === null ? 1 : Math.max(0, 1 - (day.t - c.since) / c.patience);
};

export const moodOf = (fraction: number): Mood => (fraction > 0.5 ? 'happy' : fraction > 0.2 ? 'ok' : 'sad');

export function goalMet(day: Day): boolean {
  const { ledger, goal } = day;
  switch (goal.kind) {
    case 'perfect': return ledger.perfect >= goal.n;
    case 'served': return ledger.served >= goal.n;
    case 'nobin': return ledger.binned === 0 && ledger.served > 0;
    case 'tips': return ledger.tips >= goal.n;
  }
}

export const reactionLine = (day: Day, mood: Mood): string => pick(day, REPLIES[mood]);

function close(day: Day, progress: Progress): void {
  const { ledger } = day;
  const goalWon = goalMet(day);
  const bonus = goalWon ? GOAL_BONUS * day.plan.bonusMult : 0;
  const profit = ledger.prices + ledger.tips + ledger.special - ledger.ingredients + bonus;
  progress.bank = Math.round((progress.bank + profit) * 100) / 100;
  progress.reviews = keepRecent([...[...day.reviews].reverse(), ...progress.reviews]);
  day.result = { bonus, profit, goalMet: goalWon };
  day.over = true;
  day.events.push({ type: 'closed' });
}

/** Advance the day by dt seconds. Safe at any dt: toasters and eggs are closed-form, customers act on exact times. */
export function tickDay(day: Day, progress: Progress, dt: number): void {
  if (day.over) return;
  const now = day.t;
  day.toasters.forEach((t, i) => tickToaster(t, now, dt, i, day.events));
  day.pans.forEach((p, i) => tickPan(p, dt, i, day.events));
  day.t = now + dt;

  const c = day.customer;
  if (c && c.state === 'leaving' && day.t + EPS >= c.leaveAt) {
    day.customer = null;
    day.nextCustomerAt = c.leaveAt + (1.5 + rand(day) * 2) * day.plan.gap;
  }
  if (!day.customer && day.t < day.length - EPS && day.t + EPS >= day.nextCustomerAt) {
    day.customer = newCustomer(day, progress, day.plan, day.customersToday);
    day.customersToday += 1;
  }
  const now2 = day.customer;
  if (now2 && day.t + EPS >= day.length && now2.state === 'talking' && now2.since === null) day.customer = null;
  if (day.t + EPS >= day.length && !day.customer) close(day, progress);
}

export const TRAY_SIZE = TRAY_MAX;
