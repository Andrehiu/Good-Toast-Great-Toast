import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';
import type { OrderItem } from '../../src/game/types';

// A day with shop purchases already owned: cheesy toast on the menu (cheese tub unlocked) and the wide knife. The bot makes one.
test('the bot makes a Cheesy toast with the wide knife and the cheese tub unlocked', async ({ page }) => {
  test.setTimeout(120_000);
  const d = await Driver.open(page);
  await page.evaluate(() => window.__gtgt.progress.owned.push('cheesy', 'knife'));
  await d.tapOn('#b1');
  await page.waitForFunction(() => window.__gtgt.day?.customer?.state === 'talking');
  const items: OrderItem[] = [{ recipe: 'cheesy', level: 2, cut: 'rect', done: false }];
  await page.evaluate((its) => (window.__gtgt.day!.customer!.items = its), items);
  await d.tapOn('[data-reply="ok"]');
  await d.think(1000);
  await new Bot(d).makeOrder(items);
  await d.shot('cheesy-served');
  const day = await page.evaluate(() => window.__gtgt.day!);
  expect(day.ledger.plates).toBe(1);
  expect(day.ledger.perfect).toBe(1);
  expect(d.errors).toEqual([]);
});
