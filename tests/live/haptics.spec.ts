import { expect, test } from '@playwright/test';
import { Driver } from './driver';

declare global {
  interface Window {
    buzzes: unknown[];
  }
}

test('dial and lever buzz once each through navigator.vibrate, and mute silences them', async ({ page }) => {
  await page.addInitScript(() => {
    window.buzzes = [];
    navigator.vibrate = ((pattern: VibratePattern) => {
      window.buzzes.push(pattern);
      return true;
    }) as typeof navigator.vibrate;
  });
  const d = await Driver.open(page);
  const buzzes = () => page.evaluate(() => window.buzzes);
  await d.tapOn('#b1');
  await d.tapOn('[data-reply="ok"]');
  await d.dragOnto('bin', 'toaster0');
  expect(await buzzes()).toEqual([]);

  await d.tapOnThing('dial0');
  expect(await buzzes()).toEqual([8]);

  const [x, y] = await d.centerOf('lever0');
  await d.swipe([x, y], [x, y + 40]);
  await expect.poll(buzzes).toEqual([8, 15]);

  await d.tapOn('#mute');
  await d.swipe([x, y + 40], [x, y]);
  await page.waitForFunction(() => window.__gtgt.day!.toasters[0]!.poppedAt !== null);
  expect(await buzzes()).toEqual([8, 15]);
  expect(d.errors).toEqual([]);
});
