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
    const room = (v: number) => page.waitForFunction(n =>
      window.__gtgt.view === n && !window.__gtgt.moving(), v);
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
    await d.tapOn('[data-reply="ok"]');
    await room(1);
    await expect(page.locator('#coach')).toBeVisible();
    const arrow = await d.box('#toCounter');
    const coach = await d.box('#coach');
    expect(coach.x).toBeGreaterThan(arrow.x + arrow.width);
    await d.shot('touch-' + width);
    // Empty-space swipes switch rooms. Leaving before acting must retain the tip.
    const y = height * .52;
    await d.swipe([110, y], [width - 80, y], 4);
    await room(0);
    await d.swipe([width - 80, y], [110, y], 4);
    await room(1);
    await expect(page.locator('#coach')).toHaveAttribute('data-step', 'bread');
    await expect(page.locator('#coach')).toBeVisible();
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
    await room(1);

    // This isolates delivery. Recipe fidelity is checked separately in multi and play.
    const slot = await d.boxOf('slot1');
    const [bx, by] = await d.centerOf('bin');
    await d.think();
    await d.gesture([[bx + 6, by - 5], [bx + 40, by + 40], [slot.x - 20, slot.y], [slot.x - 7, slot.y + 40]]);
    await expect.poll(async () => (await state()).slots[1]).toBeTruthy();
    const [px, py] = await d.centerOf('plate1');
    await d.swipe([px, py], [px + 8, py - height * .39], 4);
    await room(0);
    const box = await d.boxOf('cust');
    const right = box.x + box.width;
    const mid = box.y + box.height / 2;
    const deliver = async (offset: number, valid: boolean) => {
      const plate = finger(await d.centerOf('landed0'), 1);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [plate] });
      for (const x of [right, right + offset]) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: mid, id: 1 }] });
        await expect.poll(() => page.evaluate(() => window.__gtgt.feelState().highlighted)).toBe(x === right || valid);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      expect(await page.evaluate(() => window.__gtgt.feelState().highlighted)).toBe(false);
    };
    await deliver(32, false);
    expect((await state()).ledger.plates).toBe(0);
    expect((await state()).tray).toHaveLength(1);
    await deliver(9, true);
    expect((await state()).ledger.plates).toBe(1);
    expect((await state()).tray).toHaveLength(0);
    const timing = await page.evaluate(() => (window as unknown as {
      touchTiming: { samples: number[]; drags: number[] }
    }).touchTiming);
    expect(timing.drags.length).toBeGreaterThanOrEqual(6);
    console.log('touch', width, 'down to RAF ms', timing.samples.map(Math.round),
      'drag durations ms', timing.drags.map(Math.round));
    expect(d.errors).toEqual([]);
  });
}
