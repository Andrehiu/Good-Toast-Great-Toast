// A customer orders one or two toasts, often as a riddle. "Huh?" gives the plain wording.
import { ANIMALS, CUTS, LEVELS, REGULARS, REGULAR_CHANCE, recipe } from './content';
import { pick, rand, type Seeded } from './rng';
import type { Customer, Level, OrderItem, Progress, Recipe, RegularId } from './types';
import { patienceMult } from './shop';
import { menuFor, type Plan } from './ramp';

const capital = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1);

function newItem(rng: Seeded, available: readonly Recipe[], plan: Plan): OrderItem {
  const r = pick(rng, available);
  const cut = pick(rng, ['tri', 'rect'] as const);
  const level = (rand(rng) < plan.soft ? 0 : plan.dial ? 1 + Math.floor(rand(rng) * 3) : 2) as Level;
  return { recipe: r.id, level, cut, done: false };
}

/** The plan's odds decide the size; owls always bring friends. */
export function orderSize(rng: Seeded, regular: RegularId | null, plan: Plan): 1 | 2 {
  if (regular && REGULARS.find((g) => g.id === regular)?.bigOrders) return 2;
  const x = rand(rng);
  return x < plan.p3 + plan.p2 ? 2 : 1;
}

/** One riddle: the recipe's hint, the doneness word and the cut word. Always starts with a capital. */
export function riddle(rng: Seeded, item: OrderItem, tier = 1): string {
  const hints = recipe(item.recipe).says;
  const hint = tier === 0 ? hints[0]! : tier === 2 ? pick(rng, hints.slice(1)) : pick(rng, hints);
  return `${hint} ${capital(pick(rng, LEVELS[item.level]!.says))}, ${pick(rng, CUTS[item.cut].says)}`;
}

export function riddleLine(rng: Seeded, items: readonly OrderItem[], tier = 1): string {
  return items
    .map((it, i) => {
      const r = riddle(rng, it, tier);
      if (i === 0) return `${items.length > 1 ? `${['Two', 'Three'][items.length - 2]} toasts today! ` : ''}${r}, please.`;
      return ` ${i === 1 ? 'And one for my friend' : 'And one more'}: ${r}.`;
    })
    .join('');
}

export function plainLine(items: readonly OrderItem[]): string {
  const one = (it: OrderItem): string => `${recipe(it.recipe).name}, ${LEVELS[it.level]!.plain}, ${CUTS[it.cut].plain}`;
  return items.length === 1 ? `${one(items[0]!)}.` : `${items.map((it, i) => `${i + 1}) ${one(it)}`).join(' · ')}.`;
}

export function newCustomer(rng: Seeded, progress: Progress, plan: Plan, customersToday: number): Customer {
  const visit = plan.special === 'critic' && customersToday === 3 ? ('panda' as const) : null;
  const regular = visit ?? (progress.regulars.length && rand(rng) < REGULAR_CHANCE ? pick(rng, progress.regulars) : null);
  const animal = regular ?? pick(rng, ANIMALS);
  const size = orderSize(rng, regular, plan);
  const available = menuFor(progress, plan);
  const items = Array.from({ length: size }, () => newItem(rng, available, plan));
  for (const item of items) item.level = items[0]!.level;
  const reg = REGULARS.find((g) => g.id === regular);
  const patience =
    items.reduce((a, it, i) => a + (i ? 45 : 70) + 10 * (recipe(it.recipe).spreads.length + recipe(it.recipe).tops.length), 0) *
    patienceMult(progress) * (reg?.patience ?? 1);
  const words = riddleLine(rng, items, plan.riddle);
  return { animal, regular, items, state: 'talking', words, line: words, askedHuh: false, since: null, patience,
    bill: { prices: 0, tips: 0, special: 0 }, mults: [], issues: [], leaveAt: 0, reaction: null };
}
