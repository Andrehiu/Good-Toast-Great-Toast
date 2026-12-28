import { expect, test } from '@playwright/test';
import type { TouchPoint, TouchRecording } from '../../src/ui/touchLog';
import { moveOf, score, table } from '../touch/score';
import { Driver, type Pt } from './driver';

// The recorder in a real browser: it writes down real touches, the same finger paths give the same outcomes again,
// and the results screen hands the recording over. Times here are Chromium's, not a phone's.
test('touches are recorded, replayed and handed over', async ({ page, context }) => {
  test.setTimeout(120_000);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const touches = (): Promise<TouchRecording> => page.evaluate(() => window.__gtgt.touches()!);
  const openDay = async (): Promise<Driver> => {
    const d = await Driver.open(page, { url: '/?qa' });
    await d.tapOn('#b1');
    await expect(page.locator('[data-reply="ok"]')).toBeVisible({ timeout: 15_000 });
    await d.tapOn('[data-reply="ok"]');
    await expect.poll(() => page.evaluate(() => window.__gtgt.day!.customer?.state)).toBe('waiting');
    return d;
  };

  const d = await openDay();
  await d.swipe(await d.centerOf('bin'), await d.centerOf('toaster0'));
  await d.swipe(await d.centerOf('bin'), await d.centerOf('carton')); // refused
  const [x, y] = await d.centerOf('lever0');
  await d.swipe([x, y], [x, y + 40]);
  await d.tapOnThing('dial0'); // refused: the toaster is running
  const first = await touches();
  console.log(table(first));
  expect(first.gestures.map((g) => [moveOf(g), g.out])).toEqual([
    ['reply', 'ok'], ['carry bread', 'ok'], ['carry bread', 'refused'], ['lever', 'ok'], ['dial', 'refused'],
  ]);
  for (const s of score(first)) expect(s.show, s.move).not.toBeNull();

  // The same paths at the same pace on a fresh page.
  const again = await openDay();
  const cdp = await context.newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: Pt) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  for (const g of first.gestures.slice(1)) {
    await page.waitForTimeout(250);
    let at = 0;
    const main = g.path.filter((p: TouchPoint) => !p[3]).slice(0, -1);
    for (const [i, [ms, px, py]] of main.entries()) {
      await page.waitForTimeout(ms - at);
      at = ms;
      await send(i ? 'touchMove' : 'touchStart', [px, py]);
    }
    await send('touchEnd');
  }
  const second = await touches();
  console.log(table(second));
  expect(second.gestures.map((g) => [moveOf(g), g.out, g.say])).toEqual(first.gestures.map((g) => [moveOf(g), g.out, g.say]));

  // Close the day and take the recording from the results.
  await page.evaluate(() => {
    const day = window.__gtgt.day!;
    Object.assign(day, { t: day.length, customer: null, secondCustomer: null });
  });
  await expect(page.locator('#touchLog')).toContainText('5 touches recorded');
  await again.shot('touch-recording');
  await page.locator('#touchLog button', { hasText: 'Copy' }).tap();
  await expect(page.locator('#touchLog')).toContainText('Copied');
  const copied = JSON.parse(await page.evaluate(() => navigator.clipboard.readText())) as TouchRecording;
  expect(copied.gestures).toHaveLength(5);
  expect(again.errors).toEqual([]);
});

test('without ?qa nothing is recorded or offered', async ({ page }) => {
  await Driver.open(page);
  expect(await page.evaluate(() => window.__gtgt.touches())).toBeUndefined();
});
