import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { coverage } from '../../src/game/plate';
import { Driver } from './driver';
import { Human } from './human';

const TARGETS = [
  'start day', 'accept order', 'load toaster', 'pull lever', 'plate toast',
  'pick butter', 'spread butter', 'pick knife', 'cut toast', 'serve plate',
] as const;
type Target = typeof TARGETS[number];
type Step = { target: Target; attempts: number; hit: boolean };

async function playOrder(page: Page, seed: number, steps: Step[], errors: string[], info: TestInfo) {
  const d = await Driver.open(page);
  const h = new Human(await page.context().newCDPSession(page), page, 'beginner', seed);
  const state = () => page.evaluate(() => window.__gtgt.day!);
  const hint = async () => (await page.locator('#hint').textContent()) ?? '';
  const step = async (target: Target, act: () => Promise<unknown>, hit: () => Promise<boolean>, limit = 4) => {
    const result = { target, attempts: 0, hit: false };
    steps.push(result);
    while (result.attempts < limit) {
      const before = h.log.length;
      await act();
      result.attempts += h.log.length - before;
      // The HUD paints selected tools on the next game tick.
      await page.waitForTimeout(350);
      if (await hit()) {
        result.hit = true;
        break;
      }
      if (h.log.length === before) throw new Error('Step did not send a gesture: ' + target);
    }
    return result.hit;
  };

  try {
    // The day seed controls the order. The 20 independent input seeds control the thumb.
    // Seed 4 generates a single golden butter toast with a rectangular cut on day one.
    await page.evaluate(() => {
      window.addEventListener('click', () => {
        const random = Math.random;
        Math.random = () => {
          Math.random = random;
          return 4 / 2 ** 32;
        };
        setTimeout(() => { Math.random = random; }, 0);
      }, { capture: true, once: true });
    });
    await h.read();
    if (!await step('start day', async () => h.tap(await d.center('#b5')), async () => !!await state())) return;
    await page.locator('[data-reply="ok"]').waitFor({ timeout: 15_000 });
    const items = (await state()).customer?.items;
    expect(items).toMatchObject([{ recipe: 'butter', level: 2, cut: 'rect' }]);
    await h.read();
    if (!await step('accept order', async () => h.tap(await d.center('[data-reply="ok"]')),
      async () => (await state()).customer?.state === 'waiting')) return;
    await h.read();

    if (!await step('load toaster', async () => h.drag(await d.centerOf('bin'), await d.centerOf('toaster0')),
      async () => (await state()).toasters[0]!.bread !== null)) return;
    // Golden is the default dial setting. The toaster pops automatically at the target.
    if (!await step('pull lever', async () => {
      const [x, y] = await d.centerOf('lever0');
      await h.drag([x, y], [x, y + 45], { allowMiss: false });
    }, async () => (await state()).toasters[0]!.on)) return;
    await page.waitForFunction(() => window.__gtgt.day!.toasters[0]!.poppedAt !== null, null, { timeout: 55_000 });
    if (!await step('plate toast', async () => h.drag(await d.centerOf('toast0'), await d.centerOf('slot0')),
      async () => !!(await state()).slots[0])) return;
    if (!await step('pick butter', async () => h.tap(await d.centerOf('tub:butter')),
      async () => (await hint()).includes('Butter picked'))) return;
    if (!await step('spread butter', async () => h.scribble(await d.boxOf('slice0')), async () => {
      const layer = (await state()).slots[0]?.spreads.find(l => l.kind === 'butter');
      return !!layer && coverage(layer) >= 80;
    }, 3)) return;
    if (!await step('pick knife', async () => h.tap(await d.centerOf('knife')),
      async () => (await hint()).includes('Knife picked'))) return;
    if (!await step('cut toast', async () => {
      const { x, y, width, height } = await d.boxOf('slice0');
      await h.drag([x + 2, y + height / 2], [x + width + 8, y + height / 2], { allowMiss: false });
    }, async () => (await state()).slots[0]?.cut === 'rect')) return;
    await step('serve plate', async () => h.drag(await d.centerOf('plate0'), await d.centerOf('cust0')),
      async () => (await state()).ledger.plates === 1);
  } finally {
    errors.push(...d.errors);
    await info.attach(`beginner-seed-${seed}`, {
      body: JSON.stringify({ seed, steps, gestures: h.log }), contentType: 'application/json',
    });
  }
}

test('beginner first-try hits and wasted gestures on a butter-toast order across 20 seeds', async ({ browser, baseURL }, info) => {
  test.setTimeout(25 * 60_000);
  const results: { seed: number; steps: Step[]; served: boolean; wastedGestures: number; errors: string[] }[] = [];
  for (let seed = 1; seed <= 20; seed++) {
    const page = await browser.newPage({
      baseURL: baseURL!, viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true,
    });
    const steps: Step[] = [];
    const errors: string[] = [];
    try {
      await playOrder(page, seed, steps, errors, info);
    } catch (error) {
      errors.push(String(error));
    } finally {
      await page.close();
    }
    console.log('beginner', seed, errors[0]?.slice(0, 180) ?? steps.map(s => s.target + '=' + s.attempts + (s.hit ? '' : ' miss')).join(', '));
    results.push({
      seed, steps, served: steps.some(s => s.target === 'serve plate' && s.hit),
      wastedGestures: steps.reduce((sum, s) => sum + s.attempts - Number(s.hit), 0), errors,
    });
  }
  const hitRates = TARGETS.map(target => {
    const reached = results.flatMap(r => r.steps.filter(s => s.target === target && s.attempts > 0));
    const firstTryHits = reached.filter(s => s.hit && s.attempts === 1).length;
    return {
      target, firstTryHits, attemptedOrders: reached.length, unreachedOrders: results.length - reached.length,
      firstTryPercent: reached.length ? Math.round(100 * firstTryHits / reached.length) : null,
    };
  });
  console.log('beginner first-try hit rates', JSON.stringify(hitRates));
  console.log('beginner order results', JSON.stringify(results));
  // A missed knife stroke is an audit finding, never count an unplayed order as a pass.
  expect.soft(results.filter(r => !r.served).map(r => r.seed), 'Unserved seeds').toEqual([]);
  expect(results.flatMap(({ seed, errors }) => errors.map(error => ({ seed, error })))).toEqual([]);
});
