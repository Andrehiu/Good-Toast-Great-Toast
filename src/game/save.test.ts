import { describe, expect, test } from 'vitest';
import { REVIEWS_KEPT } from './content';
import { SAVE_VERSION, parse, repair, serialize } from './save';
import { newProgress } from './shop';
import type { Progress } from './types';

const rich: Progress = {
  version: 1, bank: 41.25, owned: ['cheesy', 'knife'], day: 9, regulars: ['fox'], extras: {},
  reviews: [{ animal: 'cat', stars: 4, text: 'Nice', day: 8, toasts: 2, weight: 1 }],
};

describe('saves', () => {
  test('a saved game loads back exactly', () => {
    expect(parse(serialize(rich))).toEqual(rich);
  });

  test('the save carries a version field', () => {
    expect(JSON.parse(serialize(rich)).version).toBe(SAVE_VERSION);
  });

  test('nothing, empty text and broken JSON start fresh', () => {
    for (const bad of [null, '', '{', 'not json', '[1,2', 'undefined']) expect(parse(bad)).toEqual(newProgress());
  });

  test('wrong shapes start fresh', () => {
    for (const bad of [null, 7, 'x', [], [1, 2], true]) expect(repair(bad)).toEqual(newProgress());
  });

  test('an old save without a version or newer fields still loads what it has', () => {
    expect(parse(JSON.stringify({ bank: 12.5, day: 3, owned: ['knife'] }))).toEqual({ ...newProgress(), bank: 12.5, day: 3, owned: ['knife'] });
  });

  test('a save from a newer version keeps what this version knows', () => {
    const p = parse(JSON.stringify({ ...rich, version: 99, mascot: 'cow' }));
    expect(p).toEqual(rich);
    expect('mascot' in p).toBe(false);
  });

  test('bad fields are repaired one by one', () => {
    const p = repair({
      bank: 'rich', day: -4.7, owned: ['knife', 'knife', 'gold-plating', 7, null], regulars: ['owl', 'dragon', 3],
      reviews: [{ animal: 'cat', stars: 9, text: 5, day: 'x', toasts: 99, weight: 7 }, { animal: 'robot', stars: 3 }, 'x', null],
    });
    expect(p.bank).toBe(0);
    expect(p.day).toBe(0);
    expect(p.owned).toEqual(['knife']);
    expect(p.regulars).toEqual(['owl']);
    expect(p.reviews).toEqual([{ animal: 'cat', stars: 5, text: '', day: 0, toasts: 3, weight: 1 }]);
  });

  test('numbers that are not finite are dropped; money is kept to cents', () => {
    expect(repair({ bank: Infinity }).bank).toBe(0);
    expect(repair({ bank: NaN, day: Infinity }).day).toBe(0);
    expect(repair({ bank: 3.14159 }).bank).toBe(3.14);
    expect(repair({ bank: -5 }).bank).toBe(-5);
  });

  test('an oversized review list is cut to the kept count', () => {
    const many = Array.from({ length: 500 }, () => ({ animal: 'bunny', stars: 3, text: 'ok', day: 1, toasts: 1, weight: 1 }));
    expect(repair({ reviews: many }).reviews).toHaveLength(REVIEWS_KEPT);
  });
}); 

describe('extras', () => {
  test('round trips plain JSON', () => {
    const p = repair({ extras: { cat: { fed: 3 } } });
    expect(parse(serialize(p)).extras).toEqual({ cat: { fed: 3 } });
  });
  test('loads an old save with {}', () => {
    expect(repair({ bank: 5 }).extras).toEqual({});
  });
  test('drops junk: too big values, extra keys, non-objects', () => {
    const many = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`k${i}`, i]));
    expect(Object.keys(repair({ extras: many }).extras!)).toHaveLength(16);
    expect(repair({ extras: { big: 'x'.repeat(5000), ok: 1 } }).extras).toEqual({ ok: 1 });
    expect(repair({ extras: [1, 2] }).extras).toEqual({});
    expect(repair({ extras: 'x' }).extras).toEqual({});
  });
});
