import { describe, expect, it } from 'vitest';
import { FLAGS, FLAG_IDS, isOn, parseOverride } from './flags';

describe('flags', () => {
  const SHIPPED = new Set(['cat']);
  it('are off by default unless shipped', () => {
    for (const id of FLAG_IDS) {
      expect(FLAGS[id]).toBe(SHIPPED.has(id));
      expect(isOn(id)).toBe(SHIPPED.has(id));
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
