import { expect, test } from 'vitest';
import { buy, forSale, newProgress } from './shop';

/** Buy the cheapest item each day with the day's profit, as the plan's shop bot does. */
function simulate(profitPerDay: number, days: number): { boughtOn: number[]; ownedAllOn: number | null } {
  const p = newProgress();
  const boughtOn: number[] = [];
  let ownedAllOn: number | null = null;
  for (let day = 1; day <= days; day++) {
    p.bank += profitPerDay;
    for (;;) {
      const next = forSale(p).sort((a, b) => a.cost - b.cost)[0];
      if (!next || !buy(p, next.id)) break;
      boughtOn.push(day);
    }
    if (!forSale(p).length && ownedAllOn === null) ownedAllOn = day;
  }
  return { boughtOn, ownedAllOn };
}

test.each([
  ['a quick 1-minute day (bot: about $24)', 24],
  ['a full 3-minute day (bot: about $86)', 86],
])('%s: something new at least every 3 days, everything owned by day 15', (_name, profit) => {
  const { boughtOn, ownedAllOn } = simulate(profit, 15);
  for (let start = 1; start + 2 <= (ownedAllOn ?? 15); start++) expect(boughtOn.some((d) => d >= start && d <= start + 2)).toBe(true);
  expect(ownedAllOn).not.toBeNull();
  expect(ownedAllOn!).toBeLessThanOrEqual(15);
});
