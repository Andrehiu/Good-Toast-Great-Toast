// A known regular orders their favourite (regularsBook flag). Pure: the caller passes the book, today's menu and the day's rng.
import { riddleLine } from '../../game/orders';
import type { Plan } from '../../game/ramp';
import type { Seeded } from '../../game/rng';
import type { Customer, Recipe } from '../../game/types';
import type { Book } from './book';

/** If this animal is a regular we have met and their favourite is on today's menu, the first toast becomes it and the riddle is re-spoken. Returns true if changed. */
export function applyFavourite(c: Customer, book: Book, menu: readonly Recipe[], rng: Seeded, plan: Plan): boolean {
  const page = book[c.animal];
  if (!page?.seen) return false;
  if (!menu.some((r) => r.id === page.favouriteOrder)) return false;
  if (c.items.some((it) => it.recipe === page.favouriteOrder)) return false;
  c.items[0]!.recipe = page.favouriteOrder;
  c.words = c.line = riddleLine(rng, c.items, plan.riddle);
  return true;
}
