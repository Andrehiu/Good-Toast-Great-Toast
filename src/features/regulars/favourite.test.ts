import { describe, expect, it } from 'vitest';
import { RECIPES } from '../../game/content';
import { newCustomer } from '../../game/orders';
import { menuFor, planFor } from '../../game/ramp';
import { newProgress } from '../../game/shop';
import { favouriteFor, repairBook } from './book';
import { applyFavourite } from './favourite';

const make = () => {
  const p = newProgress();
  p.day = 10;
  const plan = planFor(10, p);
  return { p, plan, menu: menuFor(p, plan) };
};

describe('favourite order', () => {
  it('leaves strangers alone and draws no random numbers', () => {
    const { p, plan, menu } = make();
    const rng = { rng: 5 };
    const c = newCustomer(rng, p, plan, 0);
    c.animal = 'bunny';
    const before = JSON.stringify(c);
    const state = rng.rng;
    expect(applyFavourite(c, repairBook(undefined), menu, rng, plan)).toBe(false);
    expect(JSON.stringify(c)).toBe(before);
    expect(rng.rng).toBe(state);
  });
  it('a met regular orders their favourite when it is on the menu, and says so', () => {
    const { p, plan } = make();
    const menu = RECIPES;
    const book = repairBook(undefined);
    const fav = favouriteFor('bunny');
    book.bunny!.seen = true;
    const rng = { rng: 9 };
    const c = newCustomer(rng, p, plan, 0);
    c.animal = 'bunny';
    c.items[0]!.recipe = menu.find((r) => r.id !== fav)!.id;
    expect(menu.some((r) => r.id === fav)).toBe(true);
    expect(applyFavourite(c, book, menu, rng, plan)).toBe(true);
    expect(c.items[0]!.recipe).toBe(fav);
    expect(c.line).toBe(c.words);
  });
  it('skips a favourite that is not on the menu yet', () => {
    const { p, plan } = make();
    const book = repairBook(undefined);
    book.bunny!.seen = true;
    const c = newCustomer({ rng: 3 }, p, plan, 0);
    c.animal = 'bunny';
    expect(applyFavourite(c, book, [], { rng: 1 }, plan)).toBe(false);
  });
});
