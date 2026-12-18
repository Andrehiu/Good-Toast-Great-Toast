// Plays a 1-minute day of prototypes/line.html with real pointer gestures at 844x390.
// Run from the repo root: node prototypes/line-bot.js  [--touch]
// --touch drives every gesture with touch events instead of the mouse. --days=N plays N days, buying what it can in between.
const { chromium, devices } = require('playwright');
const TOUCH = process.argv.includes('--touch'), DAYS = +((process.argv.find(a => a.startsWith('--days=')) || '=1').split('=')[1]);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.setDefaultTimeout(4000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = TOUCH && await ctx.newCDPSession(p);
  await p.goto('file://' + __dirname + '/line.html'); await p.waitForTimeout(300); await p.tap('#b1');
  const W = 844, H = 390, S = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
  const box = s => p.locator(s).first().boundingBox();
  const mid = async s => { const r = await box(s); return [r.x + r.width / 2, r.y + r.height / 2]; };
  // one gesture: press at path[0], move through the rest, release
  const gesture = async (path, holdMs = 0) => {
    if (TOUCH) {
      const t = (type, [x, y]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await t('touchStart', path[0]); for (const pt of path.slice(1)) { await t('touchMove', pt); await wait(12); } await wait(holdMs); await t('touchEnd', [0, 0]);
    } else {
      await p.mouse.move(...path[0]); await p.mouse.down(); for (const pt of path.slice(1)) await p.mouse.move(...pt, { steps: 2 }); await wait(holdMs); await p.mouse.up();
    }
  };
  const line = (a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  const tap = async s => { const [x, y] = await mid(s); await gesture([[x, y]]); await wait(80); };
  const drag = async (a, z) => gesture(line(await mid(a), await mid(z)));
  // pan the kitchen counter until the element sits in view, by dragging the empty strip between equipment and plates
  const show = async s => {
    for (let k = 0; k < 4; k++) {
      const r = await box(s); const cx = r.x + r.width / 2; if (r.x > 50 && r.x + r.width < W - 20) return;
      const dx = Math.max(-W * .7, Math.min(W * .7, W / 2 - cx)), y = H * .555;
      await gesture(line([W / 2 - dx / 2, y], [W / 2 + dx / 2, y])); await wait(60);
    }
  };
  const shots = new Set(), shot = async n => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `${__dirname}/l-${n}.png` }); } };
  const t0 = Date.now(); let asked = false;
  for (let dayN = 1; dayN <= DAYS; dayN++) {
  if (dayN > 1) {
    // spend the bank in the shop, cheapest first, then start the next quick day
    for (;;) { const bs = await p.locator('[data-buy]:not([disabled])').all(); if (!bs.length) break; await bs[bs.length - 1].click(); await wait(100); }
    console.log('shop:', (await S(() => __log)).filter(l => l.startsWith('bought')).join(', ') || 'nothing');
    await p.click('#b1'); await wait(300);
  }
  try {
    while (await S(() => document.getElementById('over').style.display !== 'grid')) {
      const order = await S(() => { const c = __S().cust; return c && c.state === 'talking' ? c.items.map(it => ({ lvl: it.lvl, sp: it.r.sp, tp: it.r.tp, cut: it.cut })) : null; });
      if (!order) { await wait(150); continue; }
      if (order.length > 1) await shot('multi');
      await shot('counter');
      if (!asked) { asked = true; await tap('[data-reply="huh"]'); await wait(150); await shot('huh'); }
      await tap('[data-reply="ok"]'); await wait(900);
      for (const cu of order) {
      if (await S(() => __S().view === 0)) { await tap('#toKitchen'); await wait(300); }
      // toast
      const egg = cu.tp.includes('egg');
      if (egg) { await show('#stove'); await drag('.carton', '[data-pan="0"].pan'); }
      await show('[data-tid="0"].toaster');
      if (cu.lvl === 0) { await drag('.bin', '[data-slot="2"]'); await shot('untoasted'); }
      else {
        // set the dial, press the lever down, and wait for the toaster to pop by itself
        await drag('.bin', '[data-tid="0"].toaster');
        while (await S(l => __S().toasters[0].dial !== l, cu.lvl)) await tap('[data-dial="0"]');
        const lv = await mid('[data-lever="0"]'); await gesture(line(lv, [lv[0], lv[1] + 45], 4)); await shot('toasting');
        while (await S(() => __S().toasters[0].on)) await wait(50);
        await shot('toaster'); await drag('#tb0', '[data-slot="2"]');
      }
      // spreads: tap the tub, then rub the toast in rows until it is full
      for (const sp of cu.sp) {
        await show(`.tub[data-name=${sp}]`); await tap(`.tub[data-name=${sp}]`); await show('[data-slot="2"]');
        const r = await box('[data-slot="2"] .bread'), path = [];
        for (let j = 0; j < 7; j++) { const y = r.y + r.height * (.06 + j * .145); const xs = [r.x + r.width * .04, r.x + r.width * .96]; if (j % 2) xs.reverse(); path.push(...line([xs[0], y], [xs[1], y], 6)); }
        await gesture(path); await wait(60);
        if (!shots.has('spread')) await shot('spread');
      }
      if (egg) {
        await show('[data-slot="2"]'); while (await S(() => { const e = __S().pans[0].e; return !e || e.c < 8.5; })) await wait(50);
        await shot('egg'); await drag('[data-src="panegg"]', '[data-slot="2"]');
      }
      for (const t of cu.tp.filter(t => t !== 'egg')) { await show(`.tub[data-name=${t}]`); await tap(`.tub[data-name=${t}]`); await show('[data-slot="2"]'); await tap('[data-slot="2"] .plate'); }
      await show('.knives'); await tap('.knives'); await show('[data-slot="2"]');
      const [cx, cy] = await mid('[data-slot="2"] .bread');
      await gesture(cu.cut === 'tri' ? line([cx - 45, cy - 38], [cx + 45, cy + 38]) : line([cx, cy - 42], [cx, cy + 42])); await wait(100); await shot('cut');
      // swipe the plate up, then hand it over at the counter
      const [px, py] = await mid('[data-slot="2"] .plate'); await gesture(line([px, py], [px, H * .12], 8)); await wait(700); await shot('landed');
      await drag('[data-src="landed"]', '#cust'); await wait(250); await shot('served');
      }
    }
  } catch (e) { if (await S(() => document.getElementById('over').style.display !== 'grid')) { console.log('bot step failed:', e.message.split('\n')[0]); await p.screenshot({ path: `${__dirname}/l-fail.png` }); console.log('log tail', (await S(() => __log)).slice(-6).join(' | ')); } }
  await wait(300); await p.screenshot({ path: `${__dirname}/l-end${dayN}.png` });
  console.log(TOUCH ? 'touch' : 'mouse', 'day', dayN, JSON.stringify(await S(() => ({ served: __S().served, perfect: __S().perfect, earned: +__S().coins.toFixed(2), spent: +__S().spent.toFixed(2), goal: __S().goal.t, bonus: __S().bonus, profit: +__S().profit.toFixed(2) }))), 'wall', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  console.log((await S(() => __log)).filter(l => /served|egg on/.test(l)).slice(0, 14).join(' | '));
  console.log('errors', errs.length ? errs : 'none'); await b.close();
})();
