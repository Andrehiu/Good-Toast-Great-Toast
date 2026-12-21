// Plays day-1 orders like a human and counts first-try misses. usage: node order.cjs beginner 1
const L = require('./lib.cjs'); const { Human, PROFILES } = require('./human.cjs');
const prof = PROFILES[process.argv[2]], seed = +process.argv[3] || 1;
(async () => {
  const g = await L.open(false); const { page, cdp } = g;
  const h = new Human(cdp, page, prof, seed);
  const ev = (f, arg) => page.evaluate(f, arg);
  const t0 = Date.now(); const steps = [];
  const step = async (name, act, ok, tries = 4) => { const s = { name, attempts: 0, ms: 0 }; const a = Date.now(); for (let i = 0; i < tries; i++) { s.attempts++; await act(); await h.sleep(350); if (await ok()) break; } s.ms = Date.now() - a; s.ok = await ok(); steps.push(s); return s.ok; };
  await h.read(); await g.tap([230, 297]); await h.sleep(1500); await h.read();
  const cust = await ev(() => JSON.parse(JSON.stringify(window.__gtgt.day.customer)));
  if (!cust || cust.items.length !== 1) { console.log('skip: order', cust && cust.items.length); await g.b.close(); return; }
  const it = cust.items[0]; console.log(prof.name, seed, 'order', JSON.stringify(it));
  const replyBtn = async () => { const r = await ev(() => document.querySelector('[data-reply="ok"]')?.getBoundingClientRect().toJSON()); return r && [r.x + r.width / 2, r.y + r.height / 2]; };
  await step('reply', async () => { const p = await replyBtn(); if (p) await h.tap(p); }, async () => (await ev(() => window.__gtgt.day.customer.state)) !== 'talking');
  await h.read();
  await step('bread->toaster', async () => h.drag(await g.ctr('bin'), await g.ctr('toaster0')), async () => (await ev(() => window.__gtgt.day.toasters[0].bread)) !== null);
  await step('dial', async () => { if ((await ev(() => window.__gtgt.day.toasters[0].dial)) !== it.level) await h.tap(await g.ctr('dial0')); }, async () => (await ev(() => window.__gtgt.day.toasters[0].dial)) === it.level, 4);
  await step('lever down', async () => { const lv = await g.ctr('lever0'); await h.drag(lv, [lv[0], lv[1] + 45], { allowMiss: false }); }, async () => ev(() => window.__gtgt.day.toasters[0].on));
  const w0 = Date.now();
  await page.waitForFunction(() => window.__gtgt.feelState().lights[0] === 0x8ae6a8, null, { timeout: 60000 }).catch(() => {});
  const wait = Date.now() - w0; await h.sleep(h.range(prof.reactMs));
  await step('lever up', async () => { const lv = await g.ctr('lever0'); await h.drag(lv, [lv[0], lv[1] - 45], { allowMiss: false }); }, async () => !(await ev(() => window.__gtgt.day.toasters[0].on)));
  await step('toast->plate', async () => h.drag(await g.ctr('toast0'), await g.ctr('slot0')), async () => ev(() => !!window.__gtgt.day.slots[0]));
  const cov = () => ev(() => { const s = window.__gtgt.day.slots[0]; const l = s && s.spreads[0]; return l ? l.cells.filter(c => c > 0).length / l.cells.length : 0; });
  await step('pick tub', async () => h.tap(await g.ctr('tub:' + it.recipe)), async () => true, 1);
  await step('rub', async () => { await h.scribble(await g.where('slice0'), prof.name === 'beginner' ? 6 : 5); }, async () => (await cov()) >= 0.8, 3);
  console.log('coverage', (await cov()).toFixed(2));
  if (it.cut) { await step('knife', async () => h.tap(await g.ctr('knife')), async () => true, 1); await step('cut', async () => { const b = await g.where('slice0'); const tri = it.cut === 'tri'; const a = tri ? [b.x + 2, b.y + 2] : [b.x + 2, b.y + b.height / 2], c = tri ? [b.x + b.width - 2, b.y + b.height - 2] : [b.x + b.width + 8, b.y + b.height / 2]; await h.drag(a, c, { allowMiss: false }); }, async () => ev(() => !!window.__gtgt.day.slots[0]?.cut)); }
  const bank0 = await ev(() => window.__gtgt.day.ledger?.tips ?? null);
  await step('serve', async () => h.drag(await g.ctr('slot0'), await g.ctr('cust0')), async () => ev(() => !window.__gtgt.day.slots[0]));
  const total = Date.now() - t0;
  const taps = h.log.filter(x => x.kind === 'tap').length, drags = h.log.filter(x => x.kind === 'drag').length;
  const tooActive = steps.reduce((a, s) => a + s.ms, 0);
  console.log(JSON.stringify({ profile: prof.name, seed, totalS: +(total / 1000).toFixed(1), toastWaitS: +(wait / 1000).toFixed(1), gestures: taps + drags, retries: steps.reduce((a, s) => a + s.attempts - 1, 0), humanMisses: h.log.filter(x => x.missed).length, failedSteps: steps.filter(s => !s.ok).map(s => s.name), steps: steps.map(s => `${s.name}:${s.attempts}`).join(' '), errors: g.errs }));
  await g.b.close();
})();
