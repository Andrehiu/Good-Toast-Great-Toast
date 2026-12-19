import { expect, test } from '@playwright/test';
import { plainLine, riddleLine } from '../../src/game/orders';
import type { OrderItem } from '../../src/game/types';
import { Driver } from './driver';

// The longest plain name is Avo egg toast, paired with "lightly toasted" and rectangles.
// Seed 1380 selects the longest hint, soft bread wording and rectangle wording three times.
const plain: OrderItem = { recipe: 'avoegg', level: 1, cut: 'rect', done: false };
const riddle: OrderItem = { recipe: 'eggcheese', level: 0, cut: 'rect', done: false };

test('longest order and riddle fit inside the 844×390 counter', async ({ page }) => {
  const d = await Driver.open(page);
  await d.tapOn('#b1');
  const items = [riddle, riddle, riddle];
  const words = riddleLine({ rng: 1380 }, items, 2);
  // Substitute the order on arrival, before the game renders the new customer.
  await page.evaluate(({ items, words }) => {
    const day = window.__gtgt.day!;
    day.nextCustomerAt = day.t;
    Object.defineProperty(day, 'customer', {
      configurable: true,
      get: () => null,
      set(customer) {
        Object.assign(customer, { items, words, line: words });
        Object.defineProperty(day, 'customer', { value: customer, writable: true, configurable: true });
      },
    });
  }, { items, words });

  const checkBubble = async (line: string) => {
    const bubble = page.locator('#say');
    await expect(bubble).toHaveText(line);
    await expect(bubble).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const { x, y, width, height } = await d.box('#say');
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(844);
    expect(y + height).toBeLessThanOrEqual(390);
  };
  await checkBubble(words);
  await d.shot('longest-riddle');

  const order = [plain, plain, plain];
  await page.evaluate(items => { window.__gtgt.day!.customer!.items = items; }, order);
  await d.tapOn('[data-reply="huh"]');
  await checkBubble(`Oh! I mean: ${plainLine(order)}`);
});
