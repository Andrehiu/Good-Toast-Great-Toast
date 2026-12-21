import { describe, expect, test } from 'vitest';
import { levelTarget } from './content';
import { grade, scorePlate } from './grade';
import { newPlate, paint, startSpread, COVER_CELLS } from './plate';
import type { OrderItem, Plate } from './types';

const item = (recipe: OrderItem['recipe'], level: OrderItem['level'] = 2, cut: OrderItem['cut'] = 'tri'): OrderItem => ({ recipe, level, cut, done: false });
const buttered = (d: number, cut: 'tri' | 'rect' | null = 'tri'): Plate => {
  const p = newPlate(d);
  const l = startSpread(p, 'butter')!.layer;
  COVER_CELLS.forEach((_, i) => l.cells.push(i));
  p.cut = cut;
  return p;
};

describe('grade', () => {
  test('boundaries: perfect within 4, good within 10, okay within 18, off beyond', () => {
    const t = levelTarget(2);
    expect(grade(t + 4, t).grade).toBe('Perfect');
    expect(grade(t - 4, t).grade).toBe('Perfect');
    expect(grade(t + 4.01, t).grade).toBe('Good');
    expect(grade(t + 10, t).grade).toBe('Good');
    expect(grade(t + 10.01, t).grade).toBe('Okay');
    expect(grade(t - 18, t).grade).toBe('Okay');
    expect(grade(t - 18.01, t).grade).toBe('Off');
    expect(grade(91.99, 90).grade).toBe('Perfect');
    expect(grade(92, 90).grade).toBe('Burnt');
  });
  test('soft bread: perfect only when untoasted', () => {
    expect(grade(0, 0).grade).toBe('Perfect');
    expect(grade(1, 0).grade).toBe('Perfect');
    expect(grade(2, 0).grade).toBe('Off');
  });
});

describe('payout (economy table)', () => {
  test('a flawless butter toast pays price +50%: $5 becomes $7.50', () => {
    const s = scorePlate(buttered(53), item('butter'), 1, null);
    expect(s.perfect).toBe(true);
    expect(s.pay).toBeCloseTo(7.5);
  });
  test('good +20%, okay +0%, off or burnt -30%', () => {
    expect(scorePlate(buttered(53 + 8), item('butter'), 1, null).pay).toBeCloseTo(6);
    expect(scorePlate(buttered(53 + 15), item('butter'), 1, null).pay).toBeCloseTo(5);
    expect(scorePlate(buttered(53 + 30), item('butter'), 1, null).pay).toBeCloseTo(3.5);
    expect(scorePlate(buttered(95), item('butter'), 1, null).pay).toBeCloseTo(3.5);
  });
  test('wrong spread, missing topping or wrong cut lower the tip but still pay, never below half', () => {
    const wrongCut = scorePlate(buttered(53, 'rect'), item('butter'), 1, null);
    expect(wrongCut.pay).toBeCloseTo(5 * 1.3);
    expect(wrongCut.perfect).toBe(false);
    const bare = newPlate(95);
    const awful = scorePlate(bare, item('cheesy'), 0, null);
    expect(awful.pay).toBeCloseTo(7 * 0.5);
    expect(awful.issues).toEqual(expect.arrayContaining(['burnt', 'spread', 'tops', 'cut', 'slow']));
  });
  test('patchy spread costs 0.1; an egg cooked under 7 s costs 0.2', () => {
    const p = newPlate(53);
    const l = startSpread(p, 'butter')!.layer;
    paint(l, 0.5, 0.6, 0.14);
    p.cut = 'tri';
    const s = scorePlate(p, item('butter'), 1, null);
    expect(s.issues).toContain('patchy');
    expect(s.pay).toBeCloseTo(5 * 1.4);
    const egg = newPlate(53, 3);
    egg.tops.push('egg');
    egg.cut = 'tri';
    expect(scorePlate(egg, item('sunny'), 1, null).pay).toBeCloseTo(6 * 1.3);
  });
  test('slow service: -0.15 below half patience, -0.3 below a fifth', () => {
    expect(scorePlate(buttered(53), item('butter'), 0.4, null).pay).toBeCloseTo(5 * 1.35);
    expect(scorePlate(buttered(53), item('butter'), 0.1, null).pay).toBeCloseTo(5 * 1.2);
  });
  test('fox tips 25% more on the part above the price', () => {
    expect(scorePlate(buttered(53), item('butter'), 1, 'fox').pay).toBeCloseTo(5 * (1 + 0.5 * 1.25));
    expect(scorePlate(buttered(53 + 30), item('butter'), 1, 'fox').pay).toBeCloseTo(3.5);
  });
  test('panda pays a third more for perfect and 0.2 less otherwise', () => {
    expect(scorePlate(buttered(53), item('butter'), 1, 'panda').pay).toBeCloseTo(5 * 1.5 * 1.33);
    expect(scorePlate(buttered(53 + 8), item('butter'), 1, 'panda').pay).toBeCloseTo(5 * 1.0);
  });
});

test('light grated cheese counts as missing and half density counts as done', async () => {
  const { newPlate, grateCheese, startSpread, COVER_CELLS } = await import('./plate');
  const { scorePlate } = await import('./grade');
  const p = newPlate(53);
  startSpread(p, 'butter')!.layer.cells = COVER_CELLS.map((_, i) => i);
  grateCheese(p, 0, 0.3);
  p.cut = 'rect';
  const item = { recipe: 'cheesy', level: 2, cut: 'rect', done: false } as const;
  expect(scorePlate(p, item, 1, null).issues).toContain('tops');
  p.cut = null;
  grateCheese(p, 0, 0.21);
  p.cut = 'rect';
  expect(scorePlate(p, item, 1, null).perfect).toBe(true);
});

test('four avocado taps leave a patchy order; the fifth makes it perfect', async () => {
  const { newPlate, smashAvocado, addEgg } = await import('./plate');
  const { scorePlate } = await import('./grade');
  const p = newPlate(53);
  addEgg(p, 10);
  for (let n = 0; n < 4; n++) smashAvocado(p);
  p.cut = 'rect';
  const item = { recipe: 'avoegg', level: 2, cut: 'rect', done: false } as const;
  expect(scorePlate(p, item, 1, null).issues).toContain('patchy');
  p.cut = null;
  smashAvocado(p);
  p.cut = 'rect';
  expect(scorePlate(p, item, 1, null).perfect).toBe(true);
});
