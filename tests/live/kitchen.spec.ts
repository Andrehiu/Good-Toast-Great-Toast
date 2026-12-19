import { expect, test } from '@playwright/test';
import { Driver } from './driver';

test('start fits, kitchen labels and targets align, cancelled toast stays put', async ({ page }) => {
  test.setTimeout(60_000);
  const d = await Driver.open(page);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await d.shot('start');
  expect(await page.locator('#over').evaluate(el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator('#help').tap();
  await page.getByText('Got it', { exact: true }).tap();
  await expect(page.locator('#guide')).toBeHidden();
  await d.tapOn('#b1');
  await expect(page.locator('#say')).toBeVisible();
  await d.shot('counter');
  await d.tapOn('#toKitchen');
  await page.waitForFunction(() => window.__gtgt.where('bin')!.x < 10);
  await page.evaluate(() => { window.__gtgt.day!.toasters[0]!.bread = 53; });

  for (const name of ['bin', 'carton', 'dial0', 'dial1', 'lever0', 'lever1', 'toast0', 'knife',
    'tub:butter', 'tub:jam', ...Array.from({ length: 6 }, (_, i) => 'slot' + i)]) {
    const box = await d.boxOf(name);
    expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(44);
  }
  for (const name of ['bin', 'carton', 'knife', 'tub:butter', 'tub:jam',
    ...['toaster0', 'toaster1'].flatMap(t => [0, 1, 2].map(n => t + ':' + n))]) {
    const item = await d.boxOf(name.replace(/:\d$/, ''));
    const label = await d.boxOf('label:' + name);
    expect(label.x + label.width / 2, name).toBeGreaterThan(item.x);
    expect(label.x + label.width / 2, name).toBeLessThan(item.x + item.width);
    expect(label.y + label.height / 2, name).toBeGreaterThan(item.y);
    expect(label.y + label.height / 2, name).toBeLessThan(item.y + item.height);
  }

  await page.mouse.move(...await d.centerOf('toast0'));
  await page.mouse.down();
  await page.mouse.move(400, 190);
  await expect(page.locator('#binzone')).toBeVisible();
  expect((await d.box('#binzone')).height).toBeGreaterThanOrEqual(44);
  const image = await d.shot('kitchen-drag');
  const red = await page.evaluate(async src => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.drawImage(img, -400, -190);
    return ctx.getImageData(0, 0, 1, 1).data[0]!;
  }, 'data:image/png;base64,' + image.toString('base64'));
  expect(red).toBeGreaterThan(120);

  const [clientX, clientY] = await d.centerOf('slot0');
  await page.mouse.move(clientX, clientY);
  await page.dispatchEvent('canvas', 'pointercancel', { clientX, clientY });
  await expect(page.locator('#binzone')).toBeHidden();
  await page.mouse.up();
  expect(await page.evaluate(() => window.__gtgt.day!.toasters[0]!.bread)).toBe(53);
  expect(await page.evaluate(() => window.__gtgt.day!.slots[0])).toBeNull();
  // A fresh gesture must still work after cancellation.
  await page.mouse.move(...await d.centerOf('toast0'));
  await page.mouse.down();
  await page.mouse.move(clientX, clientY);
  await page.mouse.up();
  const plate = await d.boxOf('plate0');
  expect(Math.min(plate.width, plate.height)).toBeGreaterThanOrEqual(44);
  const cost = await page.evaluate(() => window.__gtgt.day!.ledger.ingredients);
  await d.tapOnThing('tub:butter');
  await page.mouse.move(...await d.centerOf('slice0'));
  await page.mouse.down();
  await page.mouse.move(clientX + 20, clientY);
  expect(await page.evaluate(() => window.__gtgt.day!.slots[0]!.spreads.length)).toBe(1);
  await page.dispatchEvent('canvas', 'pointercancel');
  await page.mouse.up();
  expect(await page.evaluate(() => window.__gtgt.day!.slots[0]!.spreads)).toEqual([]);
  expect(await page.evaluate(() => window.__gtgt.day!.ledger.ingredients)).toBe(cost);
  expect(d.errors).toEqual([]);
});
