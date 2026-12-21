import { describe, expect, it } from 'vitest';
import { greatDay, photoWorthy, shouldOffer } from './rule';
import { GREAT_DAY_MIN_REVIEWS } from './numbers';

const five = Array<number>(GREAT_DAY_MIN_REVIEWS).fill(5);

describe('photoWorthy', () => {
  it('a day of 5-star reviews is great', () => {
    expect(photoWorthy({ stars: five, newRegular: false })).toBe(true);
  });
  it('a new regular is enough on its own', () => {
    expect(photoWorthy({ stars: [2], newRegular: true })).toBe(true);
  });
  it('an average day is not', () => {
    expect(photoWorthy({ stars: [3, 3, 4, 3], newRegular: false })).toBe(false);
  });
  it('one lucky review is not a great day', () => {
    expect(greatDay(five.slice(1))).toBe(false);
    expect(photoWorthy({ stars: [], newRegular: false })).toBe(false);
  });
});

describe('shouldOffer', () => {
  const s = { stars: five, newRegular: true };
  it('offers on a worthy day', () => expect(shouldOffer(s, 4, 3)).toBe(true));
  it('offers on the very first worthy day', () => expect(shouldOffer(s, 1, null)).toBe(true));
  it('offers at most once per day', () => expect(shouldOffer(s, 4, 4)).toBe(false));
  it('never offers on an unworthy day', () => expect(shouldOffer({ stars: [1], newRegular: false }, 5, null)).toBe(false));
});
