import { expect, test } from '@playwright/test';
import { plainLine, riddleLine } from '../../src/game/orders';
import { CUTS, LEVELS, RECIPES, recipe } from '../../src/game/content';
import type { Cut, Level, OrderItem } from '../../src/game/types';
import { pick } from '../../src/game/rng';
import { Driver } from './driver';

// Riddle punctuation depends only on order size. Each item can independently
// use the longest recipe hint, doneness phrase and cut phrase.
function longestLines() {
  const options: OrderItem[] = [];
  for (const { id } of RECIPES) {
    for (const level of LEVELS.keys()) {
      for (const cut of Object.keys(CUTS) as Cut[]) {
        options.push({ recipe: id, level: level as Level, cut, done: false });
      }
    }
  }
  const longest = (phrases: readonly string[]) => Math.max(...phrases.map(p => p.length));
  const lengths = new Map(options.map(item => [item,
    longest(recipe(item.recipe).says) + longest(LEVELS[item.level]!.says) + longest(CUTS[item.cut].says),
  ]));
  let order: OrderItem[] = [];
  let plain = '';
  let items: OrderItem[] = [];
  let bound = 0;
  function visit(candidate: OrderItem[], length: number): void {
    const line = plainLine(candidate);
    if (line.length > plain.length) {
      plain = line;
      order = candidate;
    }
    // Longer orders only add words. Compare the variable parts for equal sizes.
    if (candidate.length > items.length || (candidate.length === items.length && length > bound)) {
      items = candidate;
      bound = length;
    }
    if (candidate.length < 3) {
      for (const item of options) visit([...candidate, item], length + lengths.get(item)!);
    }
  }
  for (const item of options) visit([item], lengths.get(item)!);

  // Measure the formatter's fixed text using tier zero with a known RNG sequence.
  const sample = riddleLine({ rng: 0 }, items, 0);
  const rng = { rng: 0 };
  const fixed = sample.length - items.reduce((sum, item) => sum + recipe(item.recipe).says[0]!.length
    + pick(rng, LEVELS[item.level]!.says).length + pick(rng, CUTS[item.cut].says).length, 0);
  for (let seed = 0; seed < 100_000; seed++) {
    for (const tier of [0, 1, 2]) {
      const words = riddleLine({ rng: seed }, items, tier);
      if (words.length === fixed + bound) return { order, plain, items, words };
    }
  }
  throw new Error(`No generated riddle reached the maximum of ${fixed + bound} characters`);
}

test('longest order and riddle fit inside the 844×390 counter', async ({ page }) => {
  const { order, plain, items, words } = longestLines();
  console.log(`Longest plain order ${plain.length}, with reply prefix ${('Oh! I mean: ' + plain).length}, riddle ${words.length}`);
  const d = await Driver.open(page);
  await d.tapOn('#b1');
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
    // The absolutely positioned tail extends below the box and counts toward
    // scrollHeight. Exclude only that decoration while measuring the text.
    const tail = await page.addStyleTag({ content: '#say::after { display: none; }' });
    const size = await bubble.evaluate(el => ({
      scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
      scrollHeight: el.scrollHeight, clientHeight: el.clientHeight,
    }));
    await tail.evaluate(el => { el.parentNode!.removeChild(el); });
    console.log(line.length, size);
    expect(size.scrollWidth).toBeLessThanOrEqual(size.clientWidth);
    expect(size.scrollHeight).toBeLessThanOrEqual(size.clientHeight);
    const { x, y, width, height } = await d.box('#say');
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(844);
    expect(y + height).toBeLessThanOrEqual(390);
  };
  await checkBubble(words);
  await d.shot('longest-riddle');

  await page.evaluate(items => { window.__gtgt.day!.customer!.items = items; }, order);
  await d.tapOn('[data-reply="huh"]');
  await checkBubble(`Oh! I mean: ${plain}`);
});
