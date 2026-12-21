import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';

// The first week at 1-minute length, in real time (about 8 minutes). Run with `npm run live:ramp`.
// The log must show one new feature a day, in order.
test('the bot plays days 1 to 7 and the features arrive in order', async ({ page }) => {
  test.setTimeout(900_000);
  const d = await Driver.open(page);
  const bot = new Bot(d);
  await d.tapOn('#b1');
  const log: string[] = [];
  for (let day = 1; day <= 7; day++) {
    const plan = await page.evaluate(() => ({ n: window.__gtgt.day!.number, feature: window.__gtgt.day!.plan.feature }));
    const stats = await bot.playDay();
    const line = `day ${plan.n}: ${plan.feature} | served ${stats.served}, profit ${stats.profit}`;
    log.push(line);
    console.log(line);
    await d.think(300);
    if (day < 7) {
      await d.tapOn('#summary-continue');
      await d.tapOn('#b1');
    }
  }
  expect(log.map((l) => l.split(' | ')[0])).toEqual([
    'day 1: Butter and jam toast, golden only',
    'day 2: Dial levels: light, golden, extra',
    'day 3: Soft bread orders',
    'day 4: Eggs: Sunny toast',
    'day 5: 2-toast orders',
    'day 6: Harder riddles',
    'day 7: Rush hour',
  ]);
  expect(d.errors).toEqual([]);
});
