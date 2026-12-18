import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';

// A full 3-minute day in real time (about 3.5 minutes). Not part of `npm run qa`; run it with `npm run live:day`.
test('the bot plays a full 3-minute day and earns $70 to $100', async ({ page }) => {
  test.setTimeout(420_000);
  const d = await Driver.open(page);
  await d.tapOn('#b5');
  const stats = await new Bot(d).playDay();
  await d.think(300);
  await d.shot('day-summary');
  console.log('full day', JSON.stringify(stats));
  await expect(page.locator('#over')).toContainText('done!');
  expect(stats.profit).toBeGreaterThanOrEqual(70);
  expect(stats.profit).toBeLessThanOrEqual(100);
  expect(d.errors).toEqual([]);
});
