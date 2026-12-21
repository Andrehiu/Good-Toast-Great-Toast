import { expect, test } from '@playwright/test';
import { Driver } from './driver';

test('one tap on the bin or carton sends an item; nothing free shows a busy note', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 844, height: 390 });
  const d = await Driver.open(page);
  await page.locator('#help').tap();
  await page.getByText('Got it', { exact: true }).tap();
  await d.tapOn('#b1');
  await expect(page.locator('#say')).toBeVisible();
  const state = () => page.evaluate(() => ({ t: window.__gtgt.day!.toasters.map(t => t.bread), p: window.__gtgt.day!.pans.map(p => p.egg), cost: window.__gtgt.day!.ledger.ingredients }));
  const shot = process.env.F6_SHOTS;
  const before = await state();
  // Screenshot mode only: run the page clock at a tenth speed so the 130 ms flight can be photographed.
  if (shot) await page.evaluate(() => { const o = performance.now.bind(performance), t0 = o(); performance.now = () => t0 + (o() - t0) * 0.1; });

  await d.tapOnThing('bin');
  if (shot) await page.screenshot({ path: shot + '/tap-bread-in-flight.png' });
  await expect.poll(async () => (await state()).t[0]).not.toBeNull();
  const afterBread = await state();
  expect(afterBread.t[1]).toBeNull();
  expect(afterBread.cost).toBeGreaterThan(before.cost);

  await d.tapOnThing('carton');
  if (shot) await page.screenshot({ path: shot + '/tap-egg-in-flight.png' });
  await expect.poll(async () => (await state()).p[0]).not.toBeNull();

  // Fill the rest, then a tap with nothing free costs nothing and says why.
  for (let i = 1; i < afterBread.t.length; i++) {
    await d.tapOnThing('bin');
    await expect.poll(async () => (await state()).t[i]).not.toBeNull();
  }
  for (let i = 1; i < afterBread.p.length; i++) {
    await d.tapOnThing('carton');
    await expect.poll(async () => (await state()).p[i]).not.toBeNull();
  }
  const full = await state();
  await d.tapOnThing('bin');
  await expect(page.getByText('Toaster is busy')).toBeVisible();
  if (shot) await page.screenshot({ path: shot + '/tap-busy-toaster.png' });
  await d.tapOnThing('carton');
  await expect(page.getByText('Pans are full')).toBeVisible();
  if (shot) await page.screenshot({ path: shot + '/tap-busy-pans.png' });
  const end = await state();
  expect(end.cost).toBe(full.cost);
  expect(end.t.map(b => b !== null)).toEqual(full.t.map(b => b !== null));
  expect(end.p.map(b => b !== null)).toEqual(full.p.map(b => b !== null));
  expect(d.errors).toEqual([]);
});
