import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';
import { SAVE_KEY } from '../../src/game/save';

// No injected progress, clock manipulation or day skips. Exercise the summary's
// Next day button twice before reloading to check the entire banked save.
test('three consecutive quick days, a shop purchase and a cold reload', async ({ page }) => {
  test.setTimeout(660_000);
  const driver = await Driver.open(page);
  const bot = new Bot(driver);
  const drag = driver.dragOnto.bind(driver);
  let attempts = 0;
  driver.dragOnto = async (from, to) => {
    if (to === 'cust') attempts++;
    await drag(from, to);
  };
  for (let day = 1; day <= 3; day++) {
    attempts = 0;
    await driver.tapOn('#b1');
    await page.waitForFunction(number => window.__gtgt.day?.number === number, day);
    const stats = await bot.playDay();
    await expect(page.locator('#over')).toContainText(`Day ${day} done!`);
    await driver.tapOn('#summary-continue');
    if (day === 1) {
      for (const size of [{ width: 740, height: 360 }, { width: 844, height: 390 }]) {
        await page.setViewportSize(size);
        for (const id of ['#b1', '#b5']) {
          const button = page.locator(id);
          await expect(button).toBeInViewport({ ratio: 1 });
          const box = (await button.boundingBox())!;
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.y).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(size.width);
          expect(box.y + box.height).toBeLessThanOrEqual(size.height);
        }
      }
    }
    expect(stats.served).toBeGreaterThan(0);
    expect(stats.plates).toBeGreaterThanOrEqual(stats.served);
    console.log('consecutive day', day, stats, { attempts });
    expect(attempts, 'Every handoff must work first time').toBe(stats.plates);
  }

  const before = await page.evaluate(() => window.__gtgt.progress);
  const button = page.locator('[data-buy="cheesy"]');
  await expect(button).toBeEnabled();
  const price = Number((await button.innerText()).replace(/[^0-9.]/g, ''));
  expect(price).toBeGreaterThan(0);
  await driver.tapOn('[data-buy="cheesy"]');
  await expect(button).toHaveCount(0);
  const progress = await page.evaluate(() => window.__gtgt.progress);
  expect(progress.day).toBe(3);
  expect(progress.bank).toBeCloseTo(before.bank - price, 2);
  expect(progress.owned).toContain('cheesy');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), SAVE_KEY)).toMatchObject({ ...progress });
  await page.reload();
  await page.waitForSelector('#app[data-ready="true"]');
  await expect(page.locator('#over')).toContainText('Day 4');
  expect(await page.evaluate(() => window.__gtgt.progress)).toEqual(progress);
  expect(driver.errors).toEqual([]);
});
