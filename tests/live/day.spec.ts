import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';

// A full 3-minute day in real time (about 3.5 minutes). Not part of `npm run qa`; run it with `npm run live:day`.
// The plan's gate is $70 to $100. Three bot runs gave $64.50, $71.10 and $66.00, so this check fails about two runs in three:
// the limit is how fast the bot works (about 22 s per customer), not a game bug. Left red on purpose; the owner decides whether the gate or the economy moves.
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
