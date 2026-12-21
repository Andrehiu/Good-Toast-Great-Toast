import { describe, expect, it } from 'vitest';
import type { Toaster } from '../game/types';
import { Streak, dingPitch, poppedDoneness } from './pitch';

const semis = (ratio: number): number => Math.round(12 * Math.log2(ratio) * 100) / 100;
const popped = (bread: number): Toaster => ({ bread, on: false, dial: 2, poppedAt: 1 });

describe('ding pitch', () => {
  it('spans about 4 semitones from pale to dark and clamps outside', () => {
    expect(semis(dingPitch(20))).toBe(0);
    expect(semis(dingPitch(35))).toBe(0);
    expect(semis(dingPitch(52.5))).toBe(2);
    expect(semis(dingPitch(70))).toBe(4);
    expect(semis(dingPitch(95))).toBe(4);
  });
  it('reads the doneness of what just popped, lowest slice first', () => {
    expect(poppedDoneness([popped(60), popped(53)])).toBe(53);
    expect(poppedDoneness([{ bread: null, on: false, dial: 2, poppedAt: null }])).toBe(0);
  });
});

describe('serve streak', () => {
  it('rises a semitone per good serve up to +5, and resets on a bad grade', () => {
    const s = new Streak();
    const run = (g: Parameters<Streak['serve']>[0]): number => semis(s.serve(g));
    expect([run('Perfect'), run('Good'), run('Okay'), run('Perfect'), run('Good'), run('Good'), run('Perfect')]).toEqual([0, 1, 2, 3, 4, 5, 5]);
    expect(run('Burnt')).toBe(0);
    expect(run('Good')).toBe(0);
    expect(run('Good')).toBe(1);
    expect(run('Off')).toBe(0);
  });
});
