import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';

// Quick 1-minute days with shopping in between, in real time. Run with `npm run live:shop`.
test('the bot plays three quick days and buys the cheapest thing it can afford after each', async ({ page }) => {
  test.setTimeout(420_000);
  const d = await Driver.open(page);
  const bot = new Bot(d);
  await d.tapOn('#b1');
  const bought: string[] = [];
  for (let day = 1; day <= 3; day++) {
    const stats = await bot.playDay();
    await d.think(300);
    await d.shot(`summary-day${day}`);
    await d.tapOn('#summary-continue');
    console.log(`day ${day}`, JSON.stringify(stats));
    const cheapest = await page.evaluate(() => {
      const open = [...document.querySelectorAll<HTMLButtonElement>('[data-buy]:not([disabled])')];
      open.sort((a, b) => Number(a.textContent!.replace(/\D/g, '')) - Number(b.textContent!.replace(/\D/g, '')));
      return open[0]?.dataset.buy ?? null;
    });
    if (cheapest) {
      await d.tapOn(`[data-buy="${cheapest}"]`);
      bought.push(cheapest);
    }
    await d.shot(`shop-day${day}`);
    if (day < 3) await d.tapOn('#b1');
  }
  console.log('bought', bought.join(', '));
  expect(bought.length).toBeGreaterThanOrEqual(2);
  expect(await page.evaluate(() => window.__gtgt.progress.owned)).toEqual(bought);
  expect(d.errors).toEqual([]);
});
