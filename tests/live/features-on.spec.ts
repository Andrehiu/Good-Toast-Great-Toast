import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';
import { openWithAllFlags, openWithFlags } from './flags';

// Wave-1 features all on: a bot day finishes cleanly and nothing overflows at phone size.
test('with every flag on, a 1-minute bot day completes with no errors and no overflow', async ({ page }) => {
  test.setTimeout(150_000);
  const d = await openWithAllFlags(page);
  const fits = (): Promise<boolean> => page.evaluate(() => {
    const e = document.documentElement;
    return e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight;
  });
  expect(page.viewportSize()).toEqual({ width: 844, height: 390 });
  expect(await fits()).toBe(true);
  await d.tapOn('#b1');
  await new Bot(d).playDay({ huhFirst: true });
  await expect(page.locator('#over')).toContainText('done!');
  expect(await fits()).toBe(true);
  expect(d.errors).toEqual([]);
});

// 054: the photo offer appears on a new regular, and Save photo downloads a PNG made on this device.
test('photo flag: the offer saves a PNG download', async ({ page }) => {
  test.setTimeout(150_000);
  const d = await openWithFlags(page, ['photo']);
  await d.tapOn('#b1');
  // Force "a new regular joined today" so the offer shows whatever the bot's reviews were.
  await page.evaluate(() => { (window.__gtgt.day as unknown as { newRegular: string | null }).newRegular = 'x'; });
  await new Bot(d).playDay({ huhFirst: true });
  await page.locator('#photo-modal').waitFor({ timeout: 10_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save photo' }).tap()]);
  expect(download.suggestedFilename()).toBe('good-toast-photo.png');
  await expect(page.locator('#photo-modal')).toHaveCount(0);
  expect(d.errors).toEqual([]);
});

test('flags off by default: no photo offer element', async ({ page }) => {
  const d = await Driver.open(page);
  expect(await page.locator('#photo-modal').count()).toBe(0);
  expect(d.errors).toEqual([]);
});

// 072: with seasons and the regulars' book on, the season visitor shows up exactly once in a day and the day still completes.
test('seasons + regularsBook: one visitor in the day, day completes, no errors', async ({ page }) => {
  test.setTimeout(150_000);
  const d = await openWithFlags(page, ['seasons', 'regularsBook']);
  await page.evaluate(() => {
    const w = window as unknown as { __visitors: Set<object>; __gtgt: { day: { customers: Array<{ visitor?: string }> } | null } };
    w.__visitors = new Set();
    setInterval(() => w.__gtgt.day?.customers.forEach((c) => { if (c.visitor) w.__visitors.add(c); }), 50);
  });
  await d.tapOn('#b1');
  await new Bot(d).playDay({ huhFirst: true });
  await expect(page.locator('#over')).toContainText('done!');
  expect(await page.evaluate(() => (window as unknown as { __visitors: Set<object> }).__visitors.size)).toBe(1);
  expect(d.errors).toEqual([]);
});
