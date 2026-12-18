// A customer orders 1 to 3 toasts, often as a riddle. "Huh?" gives the plain wording.
import { ANIMALS, CUTS, LEVELS, REGULARS, REGULAR_CHANCE, SOFT_ORDER_CHANCE, recipe } from './content';
import { pick, rand, type Seeded } from './rng';
import type { Customer, Level, OrderItem, Progress, Recipe, RegularId } from './types';
import { menu, patienceMult } from './shop';

const capital = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1);

function newItem(rng: Seeded, available: readonly Recipe[]): OrderItem {
  const r = pick(rng, available);
  const cut = pick(rng, ['tri', 'rect'] as const);
  const level = (rand(rng) < SOFT_ORDER_CHANCE ? 0 : 1 + Math.floor(rand(rng) * 3)) as Level;
  return { recipe: r.id, level, cut, done: false };
}

/** The first customer of the first day orders one toast; after that, bigger orders get more common. */
export function orderSize(rng: Seeded, regular: RegularId | null, day: number, customersToday: number): 1 | 2 | 3 {
  if (regular && REGULARS.find((g) => g.id === regular)?.bigOrders) return rand(rng) < 0.5 ? 2 : 3;
  if (day === 1 && customersToday === 0) return 1;
  const x = rand(rng);
  return x < Math.min(0.1, 0.03 * day) && day >= 3 ? 3 : x < Math.min(0.45, 0.2 + 0.05 * day) ? 2 : 1;
}

/** One riddle: the recipe's hint, the doneness word and the cut word. Always starts with a capital. */
export function riddle(rng: Seeded, item: OrderItem): string {
  return `${pick(rng, recipe(item.recipe).says)} ${capital(pick(rng, LEVELS[item.level]!.says))}, ${pick(rng, CUTS[item.cut].says)}`;
}

export function riddleLine(rng: Seeded, items: readonly OrderItem[]): string {
  return items
    .map((it, i) => {
      const r = riddle(rng, it);
      if (i === 0) return `${items.length > 1 ? `${['Two', 'Three'][items.length - 2]} toasts today! ` : ''}${r}, please.`;
      return ` ${i === 1 ? 'And one for my friend' : 'And one more'}: ${r}.`;
    })
    .join('');
}

export function plainLine(items: readonly OrderItem[]): string {
  const one = (it: OrderItem): string => `${recipe(it.recipe).name}, ${LEVELS[it.level]!.plain}, ${CUTS[it.cut].plain}`;
  return items.length === 1 ? `${one(items[0]!)}.` : `${items.map((it, i) => `${i + 1}) ${one(it)}`).join(' · ')}.`;
}

export function newCustomer(rng: Seeded, progress: Progress, day: number, customersToday: number): Customer {
  const regular = progress.regulars.length && rand(rng) < REGULAR_CHANCE ? pick(rng, progress.regulars) : null;
  const animal = regular ?? pick(rng, ANIMALS);
  const size = orderSize(rng, regular, day, customersToday);
  const available = menu(progress);
  const items = Array.from({ length: size }, () => newItem(rng, available));
  const reg = REGULARS.find((g) => g.id === regular);
  const patience =
    items.reduce((a, it, i) => a + (i ? 45 : 70) + 10 * (recipe(it.recipe).spreads.length + recipe(it.recipe).tops.length), 0) *
    patienceMult(progress) * (reg?.patience ?? 1);
  const words = riddleLine(rng, items);
  return { animal, regular, items, state: 'talking', words, line: words, askedHuh: false, since: null, patience, mults: [], issues: [], leaveAt: 0, reaction: null };
}
