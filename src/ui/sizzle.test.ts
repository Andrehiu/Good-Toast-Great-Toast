import { describe, expect, it } from 'vitest';
import { EGG_BURNT } from '../game/content';
import { sizzleVolume } from './sizzle';

describe('sizzleVolume', () => {
  it('ramps from 0.15 raw to 0.45 at the burn point and stays there', () => {
    expect(sizzleVolume(0)).toBeCloseTo(0.15);
    expect(sizzleVolume(EGG_BURNT / 2)).toBeCloseTo(0.3);
    expect(sizzleVolume(EGG_BURNT)).toBeCloseTo(0.45);
    expect(sizzleVolume(EGG_BURNT * 3)).toBeCloseTo(0.45);
  });
});
