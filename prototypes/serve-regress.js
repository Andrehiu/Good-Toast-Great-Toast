// Regression test for the serving bugs found in playtest, driven with touch at 844x390.
// A: a spread tool is still selected when you swipe the plate up. B: the toast is not cut.
// Both must still land on the counter and be servable. Run: node prototypes/serve-regress.js
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); let fails = 0;
  for (const sc of ['A', 'B']) {
    const ctx = await b.newContext({ ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), S = (f, a) => p.evaluate(f, a);
    const t = (type, [x, y]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const swipe = async (a, z) => { await t('touchStart', a); for (let i = 1; i <= 8; i++) { await t('touchMove', [a[0] + (z[0] - a[0]) * i / 8, a[1] + (z[1] - a[1]) * i / 8]); await p.waitForTimeout(12); } await t('touchEnd', [0, 0]); };
    const mid = async s => { const r = await p.locator(s).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    await p.goto('file://' + __dirname + '/line.html'); await p.waitForTimeout(300); await p.tap('#b1');
    await p.waitForFunction(() => __S().cust && __S().cust.state === 'talking'); await p.tap('[data-reply="ok"]'); await p.waitForTimeout(900);
    await S(() => { const c = __S().cust; __S().slots[1] = { d: c.items[0].tgt, sp: [], tp: [...c.items[0].r.tp], cut: null }; __render(); });
    // A: select butter and leave it selected, like a player who forgot to put it down
    if (sc === 'A') await p.tap('.tub[data-name=butter]');
    const toolBefore = await S(() => __S().tool && __S().tool.n);
    const [x, y] = await mid('[data-slot="1"] .toast'); await swipe([x, y], [x, 50]); await p.waitForTimeout(600);
    const landed = await S(() => __S().tray.length === 1 && __S().view === 0);
    if (landed) { await swipe(await mid('[data-src="landed"]'), await mid('#cust')); await p.waitForTimeout(200); }
    const served = await S(() => __S().plates);
    const sp = await S(() => __log.filter(l => l.startsWith('served')).pop() || '');
    const ok = landed && served === 1; console.log('  ', sp); if (!ok) fails++;
    console.log(`${sc}: tool before swipe=${toolBefore || 'none'} landed=${landed} served=${served} ${ok ? 'PASS' : 'FAIL'}`);
    await ctx.close();
  }
  await b.close(); process.exit(fails ? 1 : 0);
})();
