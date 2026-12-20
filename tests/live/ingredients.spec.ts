import { expect, test } from '@playwright/test';
import { Driver } from './driver';

test('avocado needs five taps and cheese needs a vertical grate', async ({ page }) => {
  const d = await Driver.open(page);
  await page.evaluate(() => {
    window.__gtgt.progress.day = 3;
    window.__gtgt.progress.owned.push('avoegg', 'cheesy');
  });
  await d.tapOn('#b1');
  await d.dragOnto('bin', 'slot0');
  await d.dragOnto('bin', 'slot1');
  await d.tapOnThing('tub:avocado');
  await d.tapOnThing('slice0');
  const avocado = () => page.evaluate(() => window.__gtgt.day!.slots[0]!.spreads[0]?.mashTaps);
  await expect.poll(avocado).toBe(1);
  await d.shot('avocado-halves');
  for (let i = 2; i <= 5; i++) {
    await d.tapOnThing('slice0');
    await expect.poll(avocado).toBe(i);
    if (i === 3) await d.shot('avocado-chunky');
  }
  await d.shot('avocado-smooth');
  await d.tapOnThing('tub:cheese');
  const b = await d.boxOf('slice1');
  const x = b.x + b.width / 2;
  await d.tapOnThing('slice1');
  expect(await page.evaluate(() => window.__gtgt.day!.slots[1]!.tops)).toEqual([]);
  await d.swipe([x, b.y + .2 * b.height], [x, b.y + .42 * b.height], 6);
  const grated = () => page.evaluate(() => window.__gtgt.day!.slots[1]!.grated ?? 0);
  await expect.poll(grated).toBeGreaterThan(.1);
  expect(await grated()).toBeLessThan(.5);
  await d.shot('cheese-light');
  await d.swipe([x, b.y + .2 * b.height], [x, b.y + .8 * b.height], 6);
  await expect.poll(grated).toBeGreaterThanOrEqual(.5);
  await d.shot('cheese-grated');
  expect(d.errors).toEqual([]);
});
