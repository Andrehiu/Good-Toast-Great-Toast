const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...devices['iPhone 13 landscape'], viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 })).newPage();
  p.setDefaultTimeout(4000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/line.html'); await p.waitForTimeout(300); await p.click('#b1');
  const box = async s => { const r = await p.locator(s).first().boundingBox(); return r; };
  const c = async s => { const r = await box(s); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const W = 844, settle = () => p.waitForTimeout(450);
  const nav = async i => { await p.click(`#nav button[data-go="${i}"]`); await settle(); };
  const drag = async (a, z) => { const [x, y] = await c(a), [X, Y] = await c(z); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(X, Y, { steps: 6 }); await p.mouse.up(); };
  const swipe = async (s, dy) => { const [x, y] = await c(s); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x, y + dy, { steps: 5 }); await p.mouse.up(); };
  const S = (f, a) => p.evaluate(f, a);
  const shots = new Set(); const shot = async n => { if (!shots.has(n)) { shots.add(n); await p.screenshot({ path: `l-${n}.png` }); } };
  const t0 = Date.now(); let asked = false;
  while (await S(() => document.getElementById('over').style.display === 'none')) {
    const cu = await S(() => { const q = __S().queue.find(q => !q.served); return q && { id: q.id, t: q.r.t, sp: q.r.sp, tp: q.r.tp, cut: q.cut }; });
    if (!cu) { await p.waitForTimeout(200); continue; }
    try {
      await nav(0); await p.locator(`[data-cid="${cu.id}"]`).first().click(); await p.waitForTimeout(150); await shot('front');
      if (!asked) { asked = true; await p.click(`[data-cid="${cu.id}"] [data-what]`); await p.waitForTimeout(150); await shot('what'); await p.click('#bookbtn'); await p.waitForTimeout(200); await shot('book'); await p.click('#bookx'); }
      await nav(1); await drag('.bagbox', '[data-tid="0"].toaster'); await swipe('[data-lever="0"]', 45);
      while (await S(() => { const t = __S().toasters[0]; return t.d !== null && t.d < 0; })) {}
      const tgt = cu.t; while (await S(t => __S().toasters[0].d < t - 1, tgt)) await p.waitForTimeout(20);
      await swipe('[data-lever="0"]', -45); await shot('toast');
      // drag toast to the right edge, hold to slide to prep, then drop on plate 0
      const [x, y] = await c('#tb0'); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(W - 15, y, { steps: 6 }); await p.waitForTimeout(900);
      const [px, py] = await c('[data-pid="0"]'); await p.mouse.move(px, py, { steps: 6 }); await p.mouse.up();
      const pb = await box('[data-pid="0"]'), cx = pb.x + pb.width / 2, cy = pb.y + pb.height / 2;
      for (const sp of cu.sp) {
        await p.click(`.tub[data-name=${sp}]`); await p.mouse.move(cx - 30, cy); await p.mouse.down();
        for (let k = 0; k < 16 && await S(() => __S().plates[0].sp.some(s => s.cov < 100)); k++) await p.mouse.move(cx + (k % 2 ? -35 : 35), cy + (k % 3 - 1) * 10, { steps: 5 });
        await p.mouse.up(); await p.click(`.tub[data-name=${sp}]`);
      }
      for (const t of cu.tp) { await p.click(`.tub[data-name=${t}]`); await p.mouse.click(cx, cy); await p.click(`.tub[data-name=${t}]`); }
      await shot('prep');
      await p.click('#knifeblock');
      if (cu.cut === 'tri') { await p.mouse.move(cx - 40, cy - 30); await p.mouse.down(); await p.mouse.move(cx + 40, cy + 30, { steps: 8 }); }
      else { await p.mouse.move(cx, cy - 35); await p.mouse.down(); await p.mouse.move(cx, cy + 35, { steps: 8 }); }
      await p.mouse.up();
      await shot('cut');
      await drag('[data-pid="0"]', '#bell'); await settle(); await p.waitForTimeout(300);
      await drag('[data-sid="0"]', `[data-cid="${cu.id}"]`);
    } catch (e) { if (await S(() => document.getElementById('over').style.display !== 'none')) break; console.log('bot step failed:', e.message.split('\n')[0]); break; }
  }
  await p.screenshot({ path: 'l-end.png' });
  console.log(JSON.stringify(await S(() => ({ served: __S().served, coins: +__S().coins.toFixed(2), perfect: __S().perfect }))), 'wall', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  console.log((await S(() => __log)).slice(0, 24).join(' | '));
  console.log('errors', errs.length ? errs : 'none'); await b.close();
})();
