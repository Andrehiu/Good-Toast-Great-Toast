// A business day: customers queue at the counter, timers run, the day closes when the clock is up and the counter is clear.
import { COST, GOALS, GOAL_BONUS, REPLIES, TRAY_MAX, TOASTER_COUNT, SLOT_COUNT, DAY_SECONDS } from './content';
import { newCustomer } from './orders';
import { menuFor, planFor, specialFor } from './ramp';
import { newPan, tickPan } from './pan';
import { EPS, between, pick, rand } from './rng';
import { earnedRegular, keepRecent } from './reviews';
import { dayLength, panCount } from './shop';
import { newToaster, tickSlots } from './toaster';
import type { Customer, Day, Goal, Mood, Progress } from './types';

export interface DayOptions {
  seed: number;
  /** Base length in seconds before "longer hours"; defaults to the full 180 s day. */
  length?: number;
}

type CustomerHook = (c: Customer, day: Day, progress: Progress, index: number) => void;
const customerHooks: CustomerHook[] = [];
/** Features add a function that may adjust each new customer. Nothing is registered while their flags are off. */
export const onNewCustomer = (fn: CustomerHook): void => void customerHooks.push(fn);

export function newDay(progress: Progress, { seed, length = DAY_SECONDS }: DayOptions): Day {
  progress.day += 1;
  const len = dayLength(progress, length);
  const plan = planFor(progress.day, progress);
  const day: Day = {
    number: progress.day, t: 0, length: len, seed, rng: seed | 0,
    goal: { kind: 'served', n: 0, text: '' }, newRegular: null, plan, special: specialFor(progress.day, menuFor(progress, plan)),
    toasters: Array.from({ length: TOASTER_COUNT * 2 }, newToaster),
    pans: Array.from({ length: panCount(progress) }, newPan),
    slots: Array.from({ length: SLOT_COUNT }, () => null),
    tray: [], customer: null, secondCustomer: null,
    get customers() {
      if (!this.customer) return [];
      return this.secondCustomer ? [this.customer, this.secondCustomer] : [this.customer];
    },
    nextCustomerAt: 1, customersToday: 0,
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

export const patience = (day: Day, c = day.customer): number => {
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
  tickSlots(day.toasters, now, dt, day.events);
  day.pans.forEach((p, i) => tickPan(p, dt, i, day.events));
  day.t = now + dt;

  const closing = day.t + EPS >= day.length;
  const capacity = day.number >= 3 ? 2 : 1;
  const queue = day.customers;
  const schedule = (after: number) => {
    day.nextCustomerAt = after + (1.5 + rand(day) * 2) * day.plan.gap;
  };

  // Only the first freed spot needs a timer. A second vacancy keeps that arrival.
  let freedAt = Infinity;
  for (let i = queue.length - 1; i >= 0; i--) {
    const c = queue[i]!;
    const departure = c.state === 'leaving' ? c.leaveAt
      : c.since !== null ? c.since + c.patience : Infinity;
    if (day.t + EPS >= departure || (closing && c.since === null)) {
      queue.splice(i, 1);
      freedAt = Math.min(freedAt, departure);
    }
  }
  if (!closing) {
    if (queue.length < capacity && day.nextCustomerAt === Infinity) {
      schedule(freedAt < Infinity ? freedAt : day.t);
    }
    while (queue.length < capacity && day.t + EPS >= day.nextCustomerAt) {
      const made = newCustomer(day, progress, day.plan, day.customersToday++);
      for (const hook of customerHooks) hook(made, day, progress, day.customersToday - 1);
      queue.push(made);
      if (queue.length < capacity) schedule(day.nextCustomerAt);
      else day.nextCustomerAt = Infinity;
    }
  }
  // Keep the front slot writable and observable by the single-customer screen.
  const front = queue[0] ?? null;
  if (day.customer !== front) day.customer = front;
  day.secondCustomer = queue[1] ?? null;
  if (closing && !front) close(day, progress);
}

export const TRAY_SIZE = TRAY_MAX;
