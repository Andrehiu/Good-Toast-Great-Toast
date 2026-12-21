// Content and tuning, ported from prototypes/line.html round 6. Changing a number here changes the balance: owner OK first.
import type { Animal, Cut, GoalKind, Level, Recipe, RecipeId, RegularId, Spread, Topping, UpgradeId } from './types';

export const DAY_SECONDS = 180;
export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 20;

export const TOAST_SPEED = 9.0; // doneness per second while the lever is down
export const GRACE = 8; // seconds a popped slice stays as it is
export const WARM = 1.4; // doneness per second after the grace
export const BURNT = 92;
export const DONENESS_MAX = 100;

export const EGG_READY = 7;
export const EGG_CRISP = 16;
export const EGG_BURNT = 24;

export const TRAY_MAX = 3;
export const SLOT_COUNT = 3;
export const TOASTER_COUNT = 1;
export const PAN_COUNT = 2;

export const GOAL_BONUS = 5;
export const MIN_REVIEWS_FOR_REGULARS = 5;
export const RATING_WINDOW = 20;
export const REVIEWS_KEPT = 40;
export const REGULAR_CHANCE = 0.3;
export const SOFT_ORDER_CHANCE = 0.2;

export const LEVELS: readonly { name: string; target: number; plain: string; says: readonly string[] }[] = [
  { name: 'untoasted', target: 0, plain: 'untoasted', says: ['not toasted, just soft bread', 'straight from the bag', 'no toaster for me'] },
  { name: 'light', target: 42, plain: 'lightly toasted', says: ['barely warm', 'just kissed by the toaster', 'a tiny bit toasty'] },
  { name: 'golden', target: 53, plain: 'golden', says: ['golden', 'nice and golden', 'sunset coloured'] },
  { name: 'extra', target: 63, plain: 'extra toasty', says: ['extra crunchy', 'dark-ish, I like a crunch', 'almost too toasty'] },
];

export const levelTarget = (l: Level): number => LEVELS[l]!.target;

export const CUTS: Record<Cut, { says: readonly string[]; plain: string }> = {
  tri: { says: ['pointy', 'corner to corner', 'in little sails'], plain: 'cut in triangles' },
  rect: { says: ['as soldiers', 'down the middle', 'in two straight halves'], plain: 'cut in rectangles' },
};

export const RECIPES: readonly Recipe[] = [
  { id: 'butter', name: 'Butter toast', spreads: ['butter'], tops: [], price: 5, says: ['Just the classic. Nothing fancy.', 'Plain and yellow, like a sunny morning.', "The one everyone's grandma makes."] },
  { id: 'jam', name: 'Jam toast', spreads: ['jam'], tops: [], price: 6, says: ['Something red and sticky!', 'Berries, but make it bread.', 'Sweet and pink on top!'] },
  { id: 'sunny', name: 'Sunny toast', spreads: [], tops: ['egg'], price: 6, says: ['Just an egg on toast, sunny side up.', 'A little sun on my bread, please.', 'Egg. Toast. Together at last.'] },
  { id: 'cheesy', name: 'Cheesy toast', spreads: ['butter'], tops: ['cheese'], price: 7, unlock: 20, says: ["Yellow on yellow. Don't judge me.", 'Buttery, then cheesy. Double gold!', 'The melty one with the slippery base.'] },
  { id: 'eggcheese', name: 'Egg & cheese', spreads: [], tops: ['egg', 'cheese'], price: 9, unlock: 25, says: ['Breakfast in one bite. No spread!', 'A sunny friend and a cheesy friend.', 'Something from a hen and something from a cow.'] },
  { id: 'avoegg', name: 'Avo egg toast', spreads: ['avocado'], tops: ['egg'], price: 10, unlock: 40, says: ['The green one with a sunny hat.', 'Smashed green, egg on top.', 'Fancy café toast. You know the one.'] },
];

export function recipe(id: RecipeId): Recipe {
  const r = RECIPES.find((x) => x.id === id);
  if (!r) throw new Error(`unknown recipe ${id}`);
  return r;
}

export const COST: Record<'bread' | Spread | Topping, number> = { bread: 0.5, butter: 0.25, jam: 0.4, avocado: 0.6, cheese: 0.4, egg: 0.5 };

export const UPGRADES: readonly { id: UpgradeId; name: string; desc: string; cost: number }[] = [
  { id: 'knife', name: 'Wide butter knife', desc: 'Each rub covers more toast', cost: 20 },
  { id: 'chairs', name: 'Comfy chairs', desc: 'Customers wait 25% longer', cost: 25 },
  { id: 'hours', name: 'Longer hours', desc: 'Days last 20% longer', cost: 30 },
  { id: 'pan2', name: 'Second pan', desc: 'Fry two eggs at once', cost: 40 },
];
export const CHAIRS_PATIENCE = 1.25;
export const HOURS_LENGTH = 1.2;
export const BRUSH = 0.14;
export const BRUSH_WIDE = 0.18;

export const GOALS: readonly { kind: GoalKind; n: readonly [number, number]; text: (n: number) => string }[] = [
  { kind: 'perfect', n: [2, 4], text: (n) => `Serve ${n} perfect toasts` },
  { kind: 'served', n: [3, 6], text: (n) => `Serve ${n} customers` },
  { kind: 'nobin', n: [1, 1], text: () => 'Throw nothing away' },
  { kind: 'tips', n: [4, 10], text: (n) => `Earn $${n} in tips` },
];

export const ANIMALS: readonly Animal[] = ['bunny', 'cat', 'bear', 'frog'];

export const REGULARS: readonly {
  id: RegularId; name: string; desc: string; need: number;
  patience?: number; tipBoost?: number; bigOrders?: boolean; critic?: boolean;
}[] = [
  { id: 'fox', name: 'Fox', desc: 'short on patience, tips 25% more', need: 3.5, patience: 0.75, tipBoost: 1.25 },
  { id: 'owl', name: 'Owl', desc: 'always orders for friends: 2 or 3 toasts', need: 4, bigOrders: true },
  { id: 'panda', name: 'Panda critic', desc: 'pays a third more for perfect, and their review counts twice', need: 4.5, critic: true },
];

export const REPLIES = {
  happy: ['Perfect! Just like I imagined.', 'Mmm, that hits the spot.', 'Ooh, lovely. Thank you!'],
  ok: ['Hmm, close enough.', "It's fine. Thanks."],
  sad: ["That's not quite what I asked for.", 'Oh. Well. Okay.'],
} as const;

export const PRAISE = ['Golden every time. My new favourite spot!', 'Cosy little place and the toast is spot on.', 'Exactly what I asked for. Will be back!', 'Ten out of ten crunch.'] as const;
export const MEH = ['Nice enough. The toast was fine.', 'Decent toast, friendly staff.', 'Not bad. Could be crunchier.'] as const;
export const GRIPES: Record<import('./types').Issue, string> = {
  burnt: 'My toast was burnt to a crisp.',
  pale: 'Barely toasted. I wanted more colour.',
  dark: 'A bit too dark for me.',
  toasted: 'I asked for soft bread and got toast.',
  spread: 'They got my spread wrong.',
  patchy: 'The spread missed whole corners.',
  runny: 'The egg was still runny.',
  eggburnt: 'The egg was overcooked.',
  tops: 'Something was missing on top.',
  cut: 'Wrong cut! I wanted the other shape.',
  slow: 'Took forever. I nearly left.',
};
