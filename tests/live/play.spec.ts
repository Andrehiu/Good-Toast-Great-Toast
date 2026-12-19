import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';

test('the bot plays a 1-minute day with real touch gestures and reaches the summary', async ({ page }) => {
  test.setTimeout(150_000);
  const d = await Driver.open(page);
  await d.tapOn('#b1');
  const bot = new Bot(d);
  const stats = await bot.playDay({ huhFirst: true });
  await page.locator('#over').waitFor({ state: 'visible', timeout: 5000 });
  await d.shot('summary');
  console.log('quick day', JSON.stringify(stats));
  await expect(page.locator('#over')).toContainText('done!');
  // The day is real time, so the count is the bot's speed: 3 on a quiet machine, 2 when the CPU is shared (software GL, four busy cores).
  // The game gives a customer every ~20 s of toasting either way; this test checks the loop works, not how fast the bot is.
  expect(stats.served).toBeGreaterThanOrEqual(2);
  expect(stats.perfect).toBeGreaterThanOrEqual(1);
  expect(stats.profit).toBeGreaterThan(5);
  expect(d.errors).toEqual([]);
});
