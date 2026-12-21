import { describe, expect, it } from 'vitest';
import { choose, defaults, repairLooks, unlockKeys } from './logic';
import { SLOTS } from './numbers';

const none = unlockKeys([], []);

describe('café looks', () => {
  it('has 4 slots with 2-3 choices and choice 0 always unlocked', () => {
    expect(SLOTS.map((s) => s.id)).toEqual(['curtains', 'mugs', 'chalkboard', 'shelf']);
    for (const s of SLOTS) {
      expect(s.choices.length).toBeGreaterThanOrEqual(2);
      expect(s.choices.length).toBeLessThanOrEqual(3);
      expect(s.choices[0]!.unlock).toBeNull();
    }
  });

  it('gives the default look on an old save or junk', () => {
    for (const raw of [undefined, null, {}, 'x', [], { curtains: 'nope', mugs: 5 }]) expect(repairLooks(raw)).toEqual(defaults());
  });

  it('rejects a locked or unknown choice and leaves looks unchanged', () => {
    expect(choose(defaults(), 'curtains', 'checks', none)).toBeNull();
    expect(choose(defaults(), 'curtains', 'nope', none)).toBeNull();
    expect(choose(defaults(), 'nope', 'plain', none)).toBeNull();
  });

  it('accepts a choice unlocked by a gift or an owned upgrade, and swaps back freely', () => {
    const keys = unlockKeys(['gift:bunny'], ['chairs']);
    const a = choose(defaults(), 'curtains', 'checks', keys)!;
    expect(a.curtains).toBe('checks');
    expect(choose(a, 'curtains', 'stripes', keys)!.curtains).toBe('stripes');
    expect(choose(a, 'curtains', 'plain', none)!.curtains).toBe('plain');
  });

  it('persists: a saved choice survives a reload through repair', () => {
    const keys = unlockKeys(['gift:cat'], []);
    const saved = JSON.parse(JSON.stringify(choose(defaults(), 'chalkboard', 'doodles', keys)));
    expect(repairLooks(saved).chalkboard).toBe('doodles');
  });
});
