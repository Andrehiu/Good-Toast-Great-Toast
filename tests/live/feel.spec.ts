import { expect, test } from '@playwright/test';
import { Driver } from './driver';

test('lift follows touch, missed drop returns, heat and pop are visible, toast lands on the slot', async ({ page }) => {
  test.setTimeout(100_000);
  const d = await Driver.open(page);
  await d.tapOn('#b1');
  await expect(page.locator('#say')).toBeVisible();
  await d.tapOn('[data-reply="ok"]');
  const cdp = await page.context().newCDPSession(page);
  const [x, y] = await d.centerOf('bin');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await page.waitForFunction(() => window.__gtgt.feelState().lift >= 1.08);
  expect(await page.evaluate(() => window.__gtgt.feelState().carriedY)).toBeCloseTo(y - 40, 0);
  // The egg carton is outside both bread drop targets on the hatch layout.
  const [missX, missY] = await d.centerOf('carton');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: missX, y: missY }] });
  await d.shot('carried-bread');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.__gtgt.feelState().lift === 0);
  expect(await page.evaluate(() => window.__gtgt.day!.toasters.map(t => t.bread))).toEqual([null, null]);
  await d.dragOnto('bin', 'toaster0');
  expect(await page.evaluate(() => window.__gtgt.day!.toasters[0]!.bread)).toBe(0);
  const [lx, ly] = await d.centerOf('lever0');
  await d.swipe([lx, ly], [lx, ly + 40]);
  await page.waitForFunction(() => {
    const { progress, lights } = window.__gtgt.feelState();
    return progress[0]! > 0 && progress[0]! < 1 && lights[0] === 0xe94a40;
  });
  await page.waitForFunction(() => window.__gtgt.feelState().lights[0] === 0x8ae6a8, null, { timeout: 55_000 });
  expect(await page.evaluate(() => window.__gtgt.feelState().progress[0])).toBe(1);
  await d.dragOnto('toast0', 'slot0');
  await page.waitForFunction(() => !!window.__gtgt.feelState().plates[0]);
  expect(await page.evaluate(() => window.__gtgt.feelState().plates[0])).toEqual([12, 254]);
  expect(await page.evaluate(() => window.__gtgt.feelState().progress[0])).toBe(0);
  expect(d.errors).toEqual([]);
});
