import { expect, test } from '@playwright/test';
import { Bot } from './bot';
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
  await page.evaluate(() => { window.__gtgt.day!.toasters[0]!.bread = 53; });

  for (const name of ['bin', 'carton', 'dial0', 'lever0', 'toast0', 'knife',
    'tub:butter', 'tub:jam', ...Array.from({ length: 3 }, (_, i) => 'slot' + i)]) {
    const box = await d.boxOf(name);
    expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(44);
  }
  for (const name of ['bin', 'carton', 'knife', 'tub:butter', 'tub:jam']) {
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

for (const [width, height] of [[844, 390], [667, 375]] as const) {
  test('every station fits and one order plays without panning at ' + width, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    const d = await Driver.open(page);
    await d.tapOn('#b1');
    await page.waitForSelector('[data-reply="ok"]');
    const order = await page.evaluate(() => window.__gtgt.day!.customer!.items);
    await d.tapOn('[data-reply="ok"]');
    expect((await d.box('#hud')).height).toBeLessThanOrEqual(height * .08 + 1);
    for (const name of ['bin', 'toaster0', 'toaster1', 'lever0', 'dial0', 'carton', 'label:pan0', 'label:pan1',
      'tub:butter', 'tub:jam', 'label:tub:avocado', 'label:tub:cheese', 'knife', 'slot0', 'slot1', 'slot2']) {
      const [x, y] = await d.centerOf(name);
      expect(x, name).toBeGreaterThan(0);
      expect(x, name).toBeLessThan(width);
      expect(y, name).toBeGreaterThan(height * .08);
      expect(y, name).toBeLessThan(height);
    }
    expect(await page.evaluate(() => window.__gtgt.where('lever1') || window.__gtgt.where('dial1'))).toBeNull();
    const trash = await d.boxOf('trash');
    expect(Math.min(trash.width, trash.height)).toBeGreaterThanOrEqual(56);
    expect(trash.x + trash.width).toBeLessThanOrEqual(width);
    expect(trash.y + trash.height).toBeLessThanOrEqual(height);
    await d.shot('kitchen-' + width);
    await new Bot(d).makeOrder(order);
    expect(await page.evaluate(() => window.__gtgt.day!.ledger.served)).toBe(1);
    expect(d.errors).toEqual([]);
  });
}

test('a bottom miss keeps the plate and a deliberate trash drop counts once', async ({ page }) => {
  const d = await Driver.open(page);
  await d.tapOn('#b1');
  await page.waitForSelector('[data-reply="ok"]');
  await d.tapOn('[data-reply="ok"]');
  await d.dragOnto('bin', 'slot0');
  const plate = await d.centerOf('plate0');
  const bottom = await page.evaluate(() => innerHeight - 3);
  await d.gesture([plate, [plate[0], bottom]]);
  const state = () => page.evaluate(() => {
    const day = window.__gtgt.day!;
    return [!!day.slots[0], day.ledger.binned];
  });
  expect(await state()).toEqual([true, 0]);
  await d.dragOnto('plate0', 'trash');
  expect(await state()).toEqual([false, 1]);
  expect(d.errors).toEqual([]);
});

for (const [width, height] of [[844, 390], [667, 375]] as const) {
  test('serve the second hatch customer first by real touch at ' + width, async ({ page }) => {
    test.setTimeout(45_000);
    await page.setViewportSize({ width, height });
    const d = await Driver.open(page);
    await page.evaluate(() => { window.__gtgt.progress.day = 2; });
    await d.tapOn('#b1');
    await page.waitForFunction(() => window.__gtgt.day?.customers.length === 1);
    // Advance only the next arrival. Orders, replies, payments and touch still go through the real game.
    await page.evaluate(() => {
      const day = window.__gtgt.day!;
      day.nextCustomerAt = day.t;
    });
    await page.waitForFunction(() => window.__gtgt.day!.customers.length === 2);
    await expect(page.locator('[data-reply="ok"]')).toHaveCount(2);
    await d.tapOn('#seat1 [data-reply="huh"]');
    expect(await page.evaluate(() => window.__gtgt.day!.customers.map(c => c.askedHuh))).toEqual([false, true]);
    await d.shot('two-hatch-customers-' + width);
    for (const seat of ['#seat0', '#seat1']) {
      const rect = await d.box(seat);
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(width);
      expect(rect.y + rect.height).toBeLessThan((await d.boxOf('bin')).y);
      await expect(page.locator(seat + ' progress')).toBeVisible();
    }
    await d.tapOn('#seat0 [data-reply="ok"]');
    await d.tapOn('#seat1 [data-reply="ok"]');
    const initial = await page.evaluate(() => ({ first: window.__gtgt.day!.customers[0]!.items, since: window.__gtgt.day!.customers[0]!.since }));
    for (const [slot, seat] of [[0, 1], [1, 0]] as const) {
      await d.dragOnto('bin', 'slot' + slot);
      await d.dragOnto('plate' + slot, 'cust' + seat);
      await expect.poll(() => page.evaluate(() => window.__gtgt.day!.ledger.plates)).toBe(slot + 1);
      if (slot === 0) {
        expect(await page.evaluate(() => {
          const [first, second] = window.__gtgt.day!.customers;
          return { items: first!.items, since: first!.since, firstState: first!.state, secondDone: second!.items.some(i => i.done) };
        })).toEqual({ items: initial.first, since: initial.since, firstState: 'waiting', secondDone: true });
      }
    }
    expect(await page.evaluate(() => window.__gtgt.day!.tray.length)).toBe(0);
    expect(d.errors).toEqual([]);
  });
}
