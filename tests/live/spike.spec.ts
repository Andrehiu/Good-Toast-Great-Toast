import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';

test('no frame reaches 250 ms during a full day including the first toast', async ({ page }) => {
  test.setTimeout(600_000);
  const d = await Driver.open(page);
  // Screenshot readbacks stall software GL. Keep the bot's real touch gestures.
  d.shot = async () => Buffer.alloc(0);
  // Under load the camera can still be sliding when the plate first becomes visible.
  const drag = d.dragOnto.bind(d);
  d.dragOnto = async (from, to) => {
    if (to === 'cust') {
      await page.waitForFunction(() => {
        const screens = document.getElementById('screens')!;
        return window.__gtgt.view === 0 && screens.getBoundingClientRect().left === 0;
      }, undefined, { timeout: 30_000 });
    }
    await drag(from, to);
  };
  const monitor = await page.evaluateHandle(() => {
    const start = performance.now();
    let last = start;
    const stats = { frames: 0, worstMs: 0, atMs: 0, view: 0, firstPlateMs: 0 };
    function sample() {
      const now = performance.now();
      const gap = now - last;
      last = now;
      stats.frames++;
      if (!window.__gtgt.day?.ledger.plates) stats.firstPlateMs = Math.max(stats.firstPlateMs, gap);
      if (gap > stats.worstMs) {
        stats.worstMs = gap;
        stats.atMs = now - start;
        stats.view = window.__gtgt.view;
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    return stats;
  });
  await d.tapOn('#b5');
  const day = await new Bot(d).playDay();
  await expect(page.locator('#over')).toContainText('done!');
  const stats = await monitor.evaluate(async result => {
    await new Promise(requestAnimationFrame);
    return result;
  });
  console.log('plates', day.plates, stats);
  expect(d.errors).toEqual([]);
  expect(day.plates).toBeGreaterThan(0);
  expect(stats.frames).toBeGreaterThan(0);
  expect(stats.worstMs).toBeLessThan(250);
});
