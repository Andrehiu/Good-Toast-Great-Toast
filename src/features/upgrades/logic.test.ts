import { describe, expect, it } from 'vitest';
import { newProgress } from '../../game/shop';
import { draw, newlyOwned, visibleUpgrades } from './logic';

const owning = (...ids: string[]) => ({ ...newProgress(), owned: ids });

describe('visible upgrades', () => {
  it('draws nothing when nothing is owned', () => {
    expect(visibleUpgrades(newProgress())).toEqual([]);
    const drawn: string[][] = [];
    draw({ replaceChildren: (...n: string[]) => drawn.push(n) }, newProgress(), (s) => s);
    expect(drawn).toEqual([[]]);
  });
  it.each(['knife', 'chairs', 'hours', 'pan2'] as const)('maps owned %s to its slot', (id) => {
    expect(visibleUpgrades(owning(id))).toEqual([{ id, slot: id }]);
  });
  it('ignores recipes and draws one box per owned upgrade', () => {
    const p = owning('knife', 'cheese', 'pan2');
    const drawn: string[][] = [];
    draw({ replaceChildren: (...n: string[]) => drawn.push(n) }, p, (s) => `box:${s}`);
    expect(drawn).toEqual([['box:knife', 'box:pan2']]);
  });
  it('reports a purchase once', () => {
    const p = owning('knife', 'chairs');
    expect(newlyOwned(p, ['knife'])).toEqual(['chairs']);
    expect(newlyOwned(p, ['knife', 'chairs'])).toEqual([]);
  });
});

describe('flag', () => {
  it('keeps the feature off by default', async () => {
    const { isOn } = await import('../flags');
    expect(isOn('upgradesVisible')).toBe(false);
  });
});
