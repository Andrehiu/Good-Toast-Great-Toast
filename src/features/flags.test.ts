import { describe, expect, it } from 'vitest';
import { FLAGS, FLAG_IDS, isOn, parseOverride } from './flags';

describe('flags', () => {
  it('are all off by default', () => {
    for (const id of FLAG_IDS) {
      expect(FLAGS[id]).toBe(false);
      expect(isOn(id)).toBe(false);
    }
  });
  it('parse a URL override', () => {
    expect([...parseOverride('?flags=cat,photo')].sort()).toEqual(['cat', 'photo']);
    expect(parseOverride('?flags=all').size).toBe(FLAG_IDS.length);
  });
  it('ignore unknown names and a missing override', () => {
    expect([...parseOverride('?flags=nope,cat')]).toEqual(['cat']);
    expect(parseOverride('').size).toBe(0);
  });
});
