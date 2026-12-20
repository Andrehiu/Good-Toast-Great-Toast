import { expect, test } from 'vitest';
import { peakLoad, seeds, simulate } from './sim';

test('replays the same campaign exactly', () => {
  expect(simulate(17)).toEqual(simulate(17));
});

test('peak counts concurrent work and uses half-open five-second windows', () => {
  expect(peakLoad([0, 0, 1, 5, 6, 6])).toBe(3);
});

test.each(seeds)('seed %i closes every day with one pair of hands', seed => {
  const days = simulate(seed);
  expect(days.map(d => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const d of days) {
    expect(d.summary).not.toBeNull();
    expect(d.orders).toBeGreaterThan(0);
    expect(Object.values(d.grades).reduce((a, b) => a + b)).toBe(d.plates);
    expect(d.actions.every(({ start, end }, i) =>
      end - start >= 0.25 && start >= (d.actions[i - 1]?.end ?? 0))).toBe(true);
  }
});
