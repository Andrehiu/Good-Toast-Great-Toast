import { expect, test } from '@playwright/test';
import { Driver, type Pt } from './driver';

for (const [width, height] of [[667, 375], [844, 390]] as const) {
  test('thumb offsets, second finger, rotation and handoff at ' + width, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    const d = await Driver.open(page);
    // Observe browser events independently of CDP command timing. This measures
    // scheduling, not physical touch-to-photon latency.
    await page.evaluate(() => {
      const samples: number[] = [];
      const drags: number[] = [];
      let start = 0;
      let moved = false;
      addEventListener('pointerdown', e => {
        if (!e.isPrimary) return;
        start = e.timeStamp;
        moved = false;
        requestAnimationFrame(() => samples.push(performance.now() - e.timeStamp));
      });
      addEventListener('pointermove', e => { if (e.isPrimary) moved = true; });
      addEventListener('pointerup', e => {
        if (e.isPrimary && moved) drags.push(e.timeStamp - start);
      });
      Object.assign(window, { touchTiming: { samples, drags } });
    });
    const human = d.practise();
    await d.tapOn('#b1');
    await expect(page.locator('[data-reply="ok"]')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#banner')).toBeVisible();
    for (const button of await page.locator('[data-reply]').all()) {
      expect(await button.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return !!hit && el.contains(hit) && rect.bottom <= document.getElementById('banner')!.getBoundingClientRect().top;
      })).toBe(true);
    }
    await human.read();
    await d.tapOn('[data-reply="ok"]');
    await expect(page.locator('#coach')).toHaveAttribute('data-step', 'bread');
    const fixed = await d.boxOf('bin');
    const landscapeSlot = await d.boxOf('slot1');
    const y = height * .94;
    await d.swipe([150, y], [width - 90, y], 4);
    expect(await d.boxOf('bin')).toEqual(fixed);
    await expect(page.locator('#coach')).toHaveAttribute('data-step', 'bread');
    await d.shot('touch-' + width);
    const cdp = await page.context().newCDPSession(page);
    const finger = ([x, y]: Pt, id: number) => ({ x, y, id });
    const bread = finger(await d.centerOf('bin'), 1);
    const dial = finger(await d.centerOf('dial0'), 2);
    const state = () => page.evaluate(() => window.__gtgt.day!);
    const initial = await state();
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[bread]});
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[bread,dial]});
    await cdp.send('Input.dispatchTouchEvent', {type:'touchCancel',touchPoints:[]});
    expect((await state()).toasters[0]).toEqual(initial.toasters[0]);
    expect((await state()).ledger.ingredients).toBe(0);
    // Fullscreen is optional; leave it before emulating a device rotation.
    await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
    await page.setViewportSize({ width: height, height: width });
    await expect(page.locator('#rot')).toBeVisible();
    const remaining = async () => {
      const { customer, t } = await state();
      expect(customer?.state).toBe('waiting');
      return customer!.patience - (t - customer!.since!);
    };
    const paused = await remaining();
    await page.waitForTimeout(500);
    expect(await remaining()).toBe(paused);
    await page.setViewportSize({ width, height });
    await expect(page.locator('#rot')).toBeHidden();
    // The CSS overlay can disappear before the browser dispatches resize.
    await expect.poll(() => d.boxOf('slot1')).toEqual(landscapeSlot);
    expect(await d.boxOf('bin')).toEqual(fixed);

    // This isolates delivery. Recipe fidelity is checked separately in multi and play.
    const slot = await d.boxOf('slot1');
    // Plates are 12 px apart at one scale, so a release more than 6 px left of slot 1 is nearer slot 0.
    const [bx, by] = await d.centerOf('bin');
    await human.drag([bx + 6, by - 5], [slot.x - 4, slot.y + 40], { exactRelease: true });
    await expect.poll(async () => (await state()).slots[1]).toBeTruthy();
    const box = await d.boxOf('cust');
    const mid = box.y + box.height / 2;
    const plate = await d.centerOf('plate1');
    const right = box.x + box.width;
    await human.drag(plate, [right + 12, mid], { exactRelease: true });
    expect((await state()).ledger.plates).toBe(0);
    expect((await state()).slots[1]).toBeTruthy();
    await d.dragOnto('plate1', 'cust');
    expect((await state()).ledger.plates).toBe(1);
    expect((await state()).slots[1]).toBeNull();
    expect(await page.locator('.drop-ready').count()).toBe(0);
    const timing = await page.evaluate(() => (window as unknown as {
      touchTiming: { samples: number[]; drags: number[] }
    }).touchTiming);
    expect(timing.drags.length).toBeGreaterThanOrEqual(4);
    console.log('touch', width, 'down to RAF ms', timing.samples.map(Math.round),
      'drag durations ms', timing.drags.map(Math.round));
    expect(d.errors).toEqual([]);
  });
}
