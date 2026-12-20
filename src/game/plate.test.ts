import { describe, expect, test } from 'vitest';
import { BRUSH, BRUSH_WIDE } from './content';
import { COVER_CELLS, classifyCut, coverage, cutPlate, newPlate, paint, paintStroke, startSpread, addTopping, addEgg, inShape } from './plate';

const layer = () => startSpread(newPlate(50), 'butter')!.layer;

describe('plate', () => {
  test('the grid is 10x10 clipped to the slice: corners above the shoulders are out', () => {
    expect(COVER_CELLS.length).toBeLessThan(100);
    expect(COVER_CELLS.length).toBeGreaterThan(80);
    expect(inShape(0.05, 0.05)).toBe(false);
    expect(inShape(0.5, 0.05)).toBe(true);
    expect(inShape(0.05, 0.95)).toBe(true);
  });

  test('a dab covers cells within the brush; the wide knife covers more', () => {
    const a = layer();
    const b = layer();
    paint(a, 0.5, 0.6, BRUSH);
    paint(b, 0.5, 0.6, BRUSH_WIDE);
    expect(a.cells.length).toBeGreaterThan(0);
    expect(b.cells.length).toBeGreaterThan(a.cells.length);
  });

  test('painting twice does not double count; rows of strokes reach 100%', () => {
    const l = layer();
    paint(l, 0.5, 0.6, BRUSH);
    const n = l.cells.length;
    paint(l, 0.5, 0.6, BRUSH);
    expect(l.cells.length).toBe(n);
    for (let j = 0; j < 7; j++) {
      const y = 0.06 + j * 0.145;
      paintStroke(l, j % 2 ? [0.96, y] : [0.04, y], j % 2 ? [0.04, y] : [0.96, y], BRUSH);
    }
    expect(coverage(l)).toBe(100);
  });

  test('a fast swipe leaves no gaps: dabs are at most half a brush apart', () => {
    const l = layer();
    paintStroke(l, [0.1, 0.7], [0.9, 0.7], BRUSH);
    const covered = COVER_CELLS.filter(([, y]) => Math.abs(y - 0.7) < 0.1).length;
    expect(l.cells.length).toBeGreaterThanOrEqual(covered - 2);
  });

  test('a spread starts once per plate, and nothing can be added after the cut', () => {
    const p = newPlate(50);
    expect(startSpread(p, 'jam')!.fresh).toBe(true);
    expect(startSpread(p, 'jam')!.fresh).toBe(false);
    expect(addTopping(p, 'cheese')).toBe(true);
    expect(addTopping(p, 'cheese')).toBe(false);
    expect(cutPlate(p, 0, 80)).toBe('rect');
    expect(cutPlate(p, 80, 0)).toBeNull();
    expect(addTopping(p, 'egg')).toBe(false);
    expect(addEgg(p, 8)).toBe(false);
    expect(startSpread(p, 'butter')).toBeNull();
  });

  test('straight swipes cut rectangles, diagonals triangles', () => {
    expect(classifyCut(0, 90)).toBe('rect');
    expect(classifyCut(90, 4)).toBe('rect');
    expect(classifyCut(70, 60)).toBe('tri');
    expect(classifyCut(-60, 70)).toBe('tri');
  });
});

test('avocado starts as halves and takes four more taps to become smooth', async () => {
  const { AVOCADO_TAPS, newPlate, layerOf, coverage, smashAvocado } = await import('./plate');
  const p = newPlate(53);
  for (let n = 1; n <= AVOCADO_TAPS; n++) {
    expect(smashAvocado(p)).toEqual({ fresh: n === 1, taps: n });
  }
  expect(coverage(layerOf(p, 'avocado')!)).toBe(100);
  expect(smashAvocado(p)).toBeNull();
});

test('grating counts vertical travel, adds cheese once and caps density', async () => {
  const { newPlate, grateCheese } = await import('./plate');
  const p = newPlate(53);
  expect(grateCheese(p, 0.3, 0.1)).toBeNull();
  expect(grateCheese(p, 0.1, 0.2)).toEqual({ fresh: true, density: 0.2 });
  expect(grateCheese(p, 0.1, -0.4)?.density).toBeCloseTo(0.6);
  expect(grateCheese(p, 0.1, 0.9)).toEqual({ fresh: false, density: 1 });
  expect(p.tops).toEqual(['cheese']);
});

test('banana slicing adds one coin per swipe and never exceeds six', async () => {
  const { sliceBanana } = await import('./plate');
  let coins = 0;
  for (let i = 1; i <= 8; i++) {
    coins = sliceBanana(coins);
    expect(coins).toBe(Math.min(i, 6));
  }
});
