import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';
import type { OrderItem } from '../../src/game/types';

// A forced 3-toast order (two toasters running at once, one egg, one soft slice): checks the long speech bubble and the bot's multi-toast routine.
test('a 3-toast order is served with gestures and the speech bubble holds all of it', async ({ page }) => {
  test.setTimeout(240_000);
  const d = await Driver.open(page);
  await d.tapOn('#b1');
  await page.waitForFunction(() => window.__gtgt.day?.customer?.state === 'talking');
  const items: OrderItem[] = [
    { recipe: 'butter', level: 2, cut: 'tri', done: false },
    { recipe: 'jam', level: 3, cut: 'rect', done: false },
    { recipe: 'sunny', level: 0, cut: 'tri', done: false },
  ];
  await page.evaluate((its) => {
    const c = window.__gtgt.day!.customer!;
    c.items = its;
    c.line = c.words = 'Three toasts today! Just the classic. Nothing fancy. Golden, pointy, please. And one for my friend: Something red and sticky! Almost too toasty, in two straight halves. And one more: Just an egg on toast, sunny side up. Straight from the bag, corner to corner.';
  }, items);
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.locator('#say').waitFor({ state: 'visible', timeout: 5000 });
  const bubble = await page.locator('#say').boundingBox();
  await d.shot('long-bubble');
  expect(bubble!.y).toBeGreaterThanOrEqual(0);
  expect(bubble!.y + bubble!.height).toBeLessThan(230);
  expect(bubble!.x + bubble!.width).toBeLessThanOrEqual(844);
  await d.tapOn('[data-reply="ok"]');
  await d.room(1);
  const bot = new Bot(d);
  await bot.makeOrder(items);
  const ledger = await page.evaluate(() => window.__gtgt.day!.ledger);
  expect(ledger.plates).toBe(3);
  expect(ledger.served).toBe(1);
  expect(d.errors).toEqual([]);
});
