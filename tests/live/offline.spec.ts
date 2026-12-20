import { expect, test } from '@playwright/test';
import { Driver } from './driver';

// Saves and the offline shell: a banked day survives a reload, and the game loads again with the network off.
test('progress survives a reload and the game opens offline', async ({ page, context }) => {
  test.setTimeout(120_000);
  const d = await Driver.open(page, { url: '/?qa' });
  await d.tapOn('#b1');
  await page.waitForFunction(() => (window.__gtgt.day?.t ?? 0) > 0.3);
  // close the day at once with $12 of sales, as a day with nobody left in the café
  await page.evaluate(() => {
    const day = window.__gtgt.day!;
    day.customer = null;
    day.ledger.prices = 12;
    day.t = day.length;
  });
  await expect(page.locator('#over')).toContainText('done!');
  await expect(page.locator('#frameReport')).toContainText('p95');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gtgt.save')!));
  expect(saved).toMatchObject({ version: 1, day: 1 });
  expect(saved.bank).toBeGreaterThan(0);

  await page.reload();
  await page.waitForSelector('#app[data-ready="true"]');
  expect(await page.evaluate(() => window.__gtgt.progress.bank)).toBe(saved.bank);
  await expect(page.locator('#over')).toContainText('Day 2');

  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15_000 });
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('#app[data-ready="true"]', { timeout: 30_000 });
  expect(await page.evaluate(() => window.__gtgt.progress.bank)).toBe(saved.bank);
  expect(d.errors).toEqual([]);
});
