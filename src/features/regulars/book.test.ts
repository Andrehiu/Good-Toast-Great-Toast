import { describe, expect, it } from 'vitest';
import { ANIMALS, RECIPES } from '../../game/content';
import type { Customer } from '../../game/types';
import { CAST, HEART_MULT, MAX_HEARTS, favouriteFor, giftsIn, heartsOf, repairBook, settleCustomer } from './book';

const served = (animal: string, recipe: string, mult: number, done = true) =>
  ({ animal, items: [{ recipe, level: 2, cut: 'tri', done }], mults: [mult] }) as unknown as Pick<Customer, 'animal' | 'items' | 'mults'>;

describe('regulars book', () => {
  it('lists at least 12 animals, including every visiting animal', () => {
    expect(CAST.length).toBeGreaterThanOrEqual(12);
    for (const a of ANIMALS) expect(CAST).toContain(a);
  });

  it('gives each animal the same favourite every time, from the real recipes', () => {
    for (const id of CAST) {
      expect(favouriteFor(id)).toBe(favouriteFor(id));
      expect(RECIPES.map((r) => r.id)).toContain(favouriteFor(id));
    }
    expect(repairBook(undefined).bunny!.favouriteOrder).toBe(repairBook({}).bunny!.favouriteOrder);
  });

  it('loads an old save (no book) as all empty', () => {
    for (const raw of [undefined, null, {}, 'junk', []]) {
      const book = repairBook(raw);
      expect(Object.keys(book)).toEqual([...CAST]);
      expect(Object.values(book).every((p) => p.hearts === 0 && !p.seen)).toBe(true);
    }
  });

  it('keeps saved hearts, capped to 3, and ignores bad values', () => {
    const book = repairBook({ bunny: { hearts: 9, seen: true }, cat: { hearts: -2 }, bear: { hearts: 'x' } });
    expect(heartsOf(book, 'bunny')).toBe(MAX_HEARTS);
    expect(heartsOf(book, 'cat')).toBe(0);
    expect(heartsOf(book, 'bear')).toBe(0);
  });

  it('earns a heart for the favourite served well, and caps at 3', () => {
    const book = repairBook(undefined);
    const fav = favouriteFor('bunny');
    for (let i = 0; i < 6; i++) settleCustomer(book, served('bunny', fav, 1.5));
    expect(heartsOf(book, 'bunny')).toBe(MAX_HEARTS);
  });

  it('never loses a heart and gives none for a bad or wrong serve', () => {
    const book = repairBook(undefined);
    const fav = favouriteFor('cat');
    const other = RECIPES.find((r) => r.id !== fav)!.id;
    expect(settleCustomer(book, served('cat', fav, 1.5))).toBe(true);
    expect(settleCustomer(book, served('cat', fav, HEART_MULT - 0.01))).toBe(false);
    expect(settleCustomer(book, served('cat', other, 1.5))).toBe(false);
    expect(settleCustomer(book, served('cat', fav, 1.5, false))).toBe(false);
    expect(heartsOf(book, 'cat')).toBe(1);
    expect(book.cat!.seen).toBe(true);
  });

  it('gives a gift key only at 3 hearts', () => {
    const book = repairBook({ fox: { hearts: 3 }, owl: { hearts: 2 } });
    expect(giftsIn(book)).toEqual(['gift:fox']);
  });
});
