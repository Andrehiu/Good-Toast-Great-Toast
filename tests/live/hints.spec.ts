import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';

test('first-order coaching follows real gestures and stays learned after reload', async ({ page }) => {
  test.setTimeout(180_000);
  const d = await Driver.open(page);
  await d.tapOn('#b1');
  const coach = page.locator('#coach');
  await expect(coach).toHaveAttribute('data-step', 'order', { timeout: 20000 });
  await d.shot('hint-order');
  // The bubble must not cover the toaster dial words (light / golden / extra).
  const clear = await page.evaluate(() => {
    const c = document.getElementById('coach')!.getBoundingClientRect();
    return [0, 1, 2].every((n) => {
      const w = window.__gtgt.where('label:toaster0:' + n)!;
      return c.bottom <= w.y || c.top >= w.y + w.height || c.right <= w.x || c.left >= w.x + w.width;
    });
  });
  expect(clear).toBe(true);
  await d.tapOn('[data-reply="huh"]');
  await expect(coach).toBeHidden();
  const items = await page.evaluate(() => window.__gtgt.day!.customer!.items);
  await d.tapOn('[data-reply="ok"]');
  await expect(coach).toHaveAttribute('data-step', 'bread');
  await page.waitForFunction(() => document.querySelector('#coach')?.textContent?.startsWith('Tap or drag'));
  await d.shot('hint-bread');
  // One hint at a time: with the coach bubble showing, the grey picked-tool bar must not also be visible.
  await expect(coach).toBeVisible();
  await expect(page.locator('#hint')).toBeHidden();
  const bot = new Bot(d);
  await bot.startToast(items[0]!);
  await bot.assemble(items[0]!, 0, 0);
  await expect(coach).toHaveAttribute('data-step', 'send');
  await d.shot('hint-serve');
  await d.dragOnto('plate0', 'cust');
  await expect(coach).toBeHidden();
  const seen = await page.evaluate(() => JSON.parse(localStorage.getItem('gtgt.save')!).tips);
  expect(seen).toEqual(['order','bread','lever','prep','plate','spread','knife','send']);
  await page.reload();
  await page.waitForSelector('#app[data-ready="true"]');
  await d.tapOn('#b1');
  await page.waitForSelector('[data-reply="huh"]');
  await expect(coach).toBeHidden();
});
