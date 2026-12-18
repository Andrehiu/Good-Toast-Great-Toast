import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';

// A full 3-minute day in real time (about 3.5 minutes). Not part of `npm run qa`; run it with `npm run live:day`.
// Pass rule: reaches the summary with no errors and makes a profit. Reports customers, toasts, perfect and profit; no money target.
test('the bot plays a full 3-minute day and reaches the summary with a profit', async ({ page }) => {
  test.setTimeout(420_000);
  const d = await Driver.open(page);
  await d.tapOn('#b5');
  const stats = await new Bot(d).playDay();
  await d.think(300);
  await d.shot('day-summary');
  console.log('full day', JSON.stringify({ customers: stats.served, toasts: stats.plates, perfect: stats.perfect, profit: stats.profit }));
  await expect(page.locator('#over')).toContainText('done!');
  expect(stats.profit).toBeGreaterThan(0);
  expect(d.errors).toEqual([]);
});
