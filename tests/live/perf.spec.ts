import { expect, test } from '@playwright/test';
import { Bot } from './bot';
import { Driver } from './driver';

// Frame time while the bot plays a quick day with the CPU throttled 4x. A real phone's GPU is not covered: the owner checks on device.
test('frame time p95 stays under 20 ms at 4x CPU throttle', async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    const frames: number[] = [];
    (window as unknown as { __frames: number[] }).__frames = frames;
    let last = performance.now();
    const loop = (now: number): void => {
      frames.push(now - last);
      last = now;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  const d = await Driver.open(page);
  await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await d.tapOn('#b1');
  await new Bot(d).playDay();
  const frames = await page.evaluate(() => (window as unknown as { __frames: number[] }).__frames.slice(30));
  const sorted = [...frames].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)]!;
  console.log(`frames ${frames.length}, p50 ${sorted[Math.floor(sorted.length / 2)]!.toFixed(1)} ms, p95 ${p95.toFixed(1)} ms, max ${sorted.at(-1)!.toFixed(1)} ms`);
  // CI runners have no GPU: p95 measured 50 ms there (PR #8), so CI guards regressions at 60 ms; the 20 ms target holds locally (owner decision).
  expect(p95).toBeLessThan(process.env.CI ? 60 : 20);
  expect(d.errors).toEqual([]);
});
