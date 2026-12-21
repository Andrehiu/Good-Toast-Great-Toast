// Game state as plain data. The UI owns one Day and one Progress; functions in src/game mutate them in place.
import type { Plan } from './ramp';

export type Level = 0 | 1 | 2 | 3; // soft (untoasted), light, golden, extra
export type DialLevel = Exclude<Level, 0>;
export type Cut = 'tri' | 'rect';
export type Spread = 'butter' | 'jam' | 'avocado';
export type Topping = 'cheese' | 'egg';
export type RecipeId = 'butter' | 'jam' | 'sunny' | 'cheesy' | 'eggcheese' | 'avoegg';
export type Animal = 'bunny' | 'cat' | 'bear' | 'frog';
export type RegularId = 'fox' | 'owl' | 'panda';
export type UpgradeId = 'chairs' | 'hours' | 'pan2' | 'knife';
export type GoalKind = 'perfect' | 'served' | 'nobin' | 'tips';
export type Grade = 'Perfect' | 'Good' | 'Okay' | 'Off' | 'Burnt';
export type Mood = 'happy' | 'ok' | 'sad';
export type Issue = 'burnt' | 'pale' | 'dark' | 'toasted' | 'spread' | 'patchy' | 'runny' | 'eggburnt' | 'tops' | 'cut' | 'slow';

export interface Recipe {
  id: RecipeId;
  name: string;
  spreads: readonly Spread[];
  tops: readonly Topping[];
  price: number;
  /** Shop price to unlock; absent means on the menu from day 1. */
  unlock?: number;
  says: readonly string[];
}

export interface Toaster {
  /** Doneness 0 to 100 of the slice inside, or null when empty. */
  bread: number | null;
  on: boolean;
  dial: DialLevel;
  /** Day time the slice popped, or null while toasting or empty. */
  poppedAt: number | null;
}

export interface Pan {
  /** Seconds the egg has cooked, or null when the pan is empty. */
  egg: number | null;
}

export interface SpreadLayer {
  kind: Spread;
  /** Indices into COVER_CELLS that this spread covers. */
  cells: number[];
  /** Avocado starts as halves and becomes smooth after four more taps. */
  mashTaps?: number;
}

export interface Plate {
  doneness: number;
  spreads: SpreadLayer[];
  tops: Topping[];
  /** Gesture progress; legacy model fixtures may omit it. */
  grated?: number;
  bananaCoins?: number;
  /** Seconds the egg cooked before it went on the toast. */
  egg: number | null;
  cut: Cut | null;
}

export interface OrderItem {
  recipe: RecipeId;
  level: Level;
  cut: Cut;
  done: boolean;
}

export interface Customer {
  animal: Animal | RegularId;
  regular: RegularId | null;
  items: OrderItem[];
  state: 'talking' | 'waiting' | 'leaving';
  /** The riddle as first spoken. */
  words: string;
  /** What the bubble shows now: the riddle, or the plain wording after "Huh?". */
  line: string;
  askedHuh: boolean;
  /** Day time of the first reply; patience runs from here. */
  since: number | null;
  /** Seconds of patience. */
  patience: number;
  /** Partial orders are only paid for on completion. */
  bill: Pick<Ledger, 'prices' | 'tips' | 'special'>;
  mults: number[];
  issues: Issue[];
  leaveAt: number;
  reaction: Mood | null;
  /** Seasonal visitor key (feature `seasons`); the face stays an existing animal until art lands. */
  visitor?: string;
}

export interface Review {
  animal: Animal | RegularId;
  stars: 1 | 2 | 3 | 4 | 5;
  text: string;
  day: number;
  toasts: number;
  /** Critics count twice in the rating. */
  weight: 1 | 2;
}

export interface Goal {
  kind: GoalKind;
  n: number;
  text: string;
}

export interface Ledger {
  prices: number;
  tips: number;
  ingredients: number;
  served: number;
  plates: number;
  perfect: number;
  binned: number;
  /** Extra money from the daily special. */
  special: number;
}

export type GameEvent =
  | { type: 'ding'; toaster: number }
  | { type: 'eggReady'; pan: number }
  | { type: 'served'; grade: Grade; perfect: boolean; pay: number }
  | { type: 'trayFull' }
  | { type: 'review'; review: Review }
  | { type: 'closed' };

/** What survives between days (saved in P7). */
export interface Progress {
  version: 1;
  bank: number;
  /** Bought recipe and upgrade ids. */
  owned: string[];
  /** Days started so far. */
  day: number;
  reviews: Review[];
  regulars: RegularId[];
  /** Per-feature saved data, keyed by feature id. Plain JSON, max 16 keys of 4 KB each. */
  extras?: Record<string, unknown>;
}

export interface Day {
  number: number;
  t: number;
  length: number;
  seed: number;
  /** Random generator state (mulberry32). Advances as the day draws numbers, so a seed replays the same day. */
  rng: number;
  goal: Goal;
  /** A regular met for the first time today, if any. */
  newRegular: RegularId | null;
  plan: Plan;
  /** Today's special: pays 50% more. */
  special: RecipeId;
  /** Left and right bread slots share one lever and dial. */
  toasters: Toaster[];
  pans: Pan[];
  slots: (Plate | null)[];
  tray: Plate[];
  /** Snapshot in arrival order, including customers finishing their reactions. */
  readonly customers: Customer[];
  /** Front of the queue for single-customer controls. Assign null to clear the counter. */
  customer: Customer | null;
  secondCustomer: Customer | null;
  nextCustomerAt: number;
  customersToday: number;
  ledger: Ledger;
  reviews: Review[];
  events: GameEvent[];
  over: boolean;
  /** Set once, when the day closes and its profit is banked. */
  result: DayResult | null;
}

export interface DayResult {
  bonus: number;
  profit: number;
  goalMet: boolean;
}
