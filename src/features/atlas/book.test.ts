import { describe, expect, it } from 'vitest';
import { CUTS, LEVELS, RECIPES } from '../../game/content';
import { isOn } from '../flags';
import { ALL_KEYS, MAX_KEYS, discover, keyOf, repairAtlas } from './book';

describe('atlas', () => {
  it('is off by default', () => expect(isOn('atlas')).toBe(false));
  it('counts every plate from existing content', () => {
    expect(ALL_KEYS.length).toBe(RECIPES.length * LEVELS.length * Object.keys(CUTS).length);
    expect(ALL_KEYS.length).toBeLessThanOrEqual(MAX_KEYS);
  });
  it('makes a key from recipe, level and cut', () => {
    expect(keyOf({ recipe: RECIPES[0]!.id, level: 2, cut: 'tri' })).toBe(`${RECIPES[0]!.id}:2:tri`);
  });
  it('dedupes: a plate is new only the first time', () => {
    const list: string[] = [];
    expect(discover(list, ALL_KEYS[0]!)).toBe(true);
    expect(discover(list, ALL_KEYS[0]!)).toBe(false);
    expect(list).toHaveLength(1);
  });
  it('ignores unknown keys', () => {
    const list: string[] = [];
    expect(discover(list, 'nope:9:x')).toBe(false);
    expect(list).toEqual([]);
  });
  it('caps the list at MAX_KEYS', () => {
    const list = Array.from({ length: MAX_KEYS }, (_, i) => `k${i}`);
    expect(discover(list, ALL_KEYS[0]!)).toBe(false);
    expect(repairAtlas(Array(300).fill(ALL_KEYS[0]!))).toEqual([ALL_KEYS[0]]);
  });
  it('loads an old save (nothing saved) as empty, and cleans junk', () => {
    for (const raw of [undefined, null, {}, 'x', 5]) expect(repairAtlas(raw)).toEqual([]);
    expect(repairAtlas([ALL_KEYS[1], 7, 'bad', ALL_KEYS[1]])).toEqual([ALL_KEYS[1]]);
  });
});
