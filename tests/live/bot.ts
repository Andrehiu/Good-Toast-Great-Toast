// A player made of touch gestures. It reads the game's state only to know where things are and what was ordered.
import { RECIPES } from '../../src/game/content';
import type { Customer, Day, OrderItem, Progress } from '../../src/game/types';
import { Driver, line, type Pt } from './driver';

declare global {
  interface Window {
    __gtgt: { day: Day | null; progress: Progress; view: number };
  }
}

const W = 844;
const H = 390;

export interface DayStats {
  served: number;
  plates: number;
  perfect: number;
  profit: number;
  goalMet: boolean;
}

export class Bot {
  readonly seen = new Set<string>();
  constructor(readonly d: Driver) {}

  private get page() {
    return this.d.page;
  }
  private day(): Promise<Day | null> {
    return this.page.evaluate(() => window.__gtgt.day);
  }
  private async shot(name: string): Promise<void> {
    if (!this.seen.has(name)) {
      this.seen.add(name);
      await this.d.shot(name);
    }
  }
  private async view(): Promise<number> {
    return this.page.evaluate(() => window.__gtgt.view);
  }

  /** Pan the kitchen counter until the element sits in view, by dragging the empty strip between equipment and plates. */
  async show(selector: string): Promise<void> {
    for (let i = 0; i < 5; i++) {
      const r = await this.d.box(selector);
      const cx = r.x + r.width / 2;
      if (r.x > 50 && r.x + r.width < W - 20) return;
      const dx = Math.max(-W * 0.7, Math.min(W * 0.7, W / 2 - cx));
      const y = H * 0.555;
      await this.d.gesture(line([W / 2 - dx / 2, y], [W / 2 + dx / 2, y]));
      await this.page.waitForTimeout(60);
    }
  }

  /** Pan the kitchen counter all the way left, where the bread bin and the first plates are in reach together. */
  async panLeft(): Promise<void> {
    for (let i = 0; i < 2; i++) {
      await this.d.gesture(line([W * 0.15, H * 0.555], [W * 0.95, H * 0.555], 10));
      await this.page.waitForTimeout(60);
    }
  }

  async until(test: () => Promise<boolean>, ms = 60000): Promise<void> {
    const t0 = Date.now();
    while (!(await test())) {
      if (Date.now() - t0 > ms) throw new Error('timed out waiting');
      await this.page.waitForTimeout(50);
    }
  }

  private async rubAll(slot: string): Promise<void> {
    const r = await this.d.box(`${slot} .bread`);
    const path: Pt[] = [];
    for (let j = 0; j < 7; j++) {
      const y = r.y + r.height * (0.06 + j * 0.145);
      const xs = [r.x + r.width * 0.04, r.x + r.width * 0.96];
      if (j % 2) xs.reverse();
      path.push(...line([xs[0]!, y], [xs[1]!, y], 6));
    }
    await this.d.think();
    await this.d.gesture(path);
  }

  /** Load a toaster for an order line: bread in, dial, lever down. Soft bread needs no toaster. */
  async startToast(it: OrderItem, tid: number): Promise<void> {
    const d = this.d;
    if (it.level === 0) return;
    if ((await this.view()) === 0) {
      await d.tapOn('#toKitchen');
      await d.think(300);
    }
    await this.panLeft();
    for (let tries = 0; tries < 3 && (await this.page.evaluate((i) => window.__gtgt.day!.toasters[i]!.bread, tid)) === null; tries++) {
      await d.dragOnto('.bin', `[data-tid="${tid}"].toaster`);
      await this.page.waitForTimeout(100);
    }
    while ((await this.page.evaluate((i) => window.__gtgt.day!.toasters[i]!.dial, tid)) !== it.level) await d.tapOn(`[data-dial="${tid}"]`);
    const lv = await d.center(`[data-lever="${tid}"]`);
    await d.swipe(lv, [lv[0], lv[1] + 45], 4);
    await this.shot('toasting');
  }

  /** Finish one plate from a started toaster (or soft bread): plate, spreads, egg, toppings, cut, and send it up. */
  async assemble(it: OrderItem, tid: number, slot: number): Promise<void> {
    const d = this.d;
    const SLOT = `[data-slot="${slot}"]`;
    const r = RECIPES.find((x) => x.id === it.recipe)!;
    const egg = r.tops.includes('egg');
    if ((await this.view()) === 0) {
      await d.tapOn('#toKitchen');
      await d.think(300);
    }
    if (egg) {
      await this.show('#stove');
      await d.dragOnto('.carton', '[data-pan="0"].pan');
    }
    if (it.level === 0) {
      await this.panLeft();
      await d.dragOnto('.bin', SLOT);
    } else {
      await this.show(`[data-tid="${tid}"].toaster`);
      await this.until(async () => (await this.page.evaluate((i) => window.__gtgt.day!.toasters[i]!.on, tid)) === false);
      await this.shot('toaster');
      await d.dragOnto(`#tb${tid}`, SLOT);
    }
    for (const sp of r.spreads) {
      await this.show(`.tub[data-name=${sp}]`);
      await d.tapOn(`.tub[data-name=${sp}]`);
      await this.show(SLOT);
      await this.rubAll(SLOT);
      await this.shot('spread');
    }
    if (egg) {
      await this.show(SLOT);
      await this.until(async () => (await this.page.evaluate(() => window.__gtgt.day!.pans[0]!.egg ?? 0)) >= 8.5);
      await this.shot('egg');
      await d.dragOnto('[data-src="panegg"]', SLOT);
    }
    for (const t of r.tops.filter((x) => x !== 'egg')) {
      await this.show(`.tub[data-name=${t}]`);
      await d.tapOn(`.tub[data-name=${t}]`);
      await this.show(SLOT);
      await d.tapOn(`${SLOT} .plate`);
    }
    await this.show('.knives');
    await d.tapOn('.knives');
    await this.show(SLOT);
    const [cx, cy] = await d.center(`${SLOT} .bread`);
    await d.swipe(...(it.cut === 'tri' ? ([[cx - 45, cy - 38], [cx + 45, cy + 38]] as const) : ([[cx, cy - 42], [cx, cy + 42]] as const)));
    await this.shot('cut');
    const [px, py] = await d.center(`${SLOT} .plate`);
    await d.swipe([px, py], [px, H * 0.12], 8);
    await d.think(600);
    await this.shot('landed');
  }

  /** Make every plate of an order. Both toasters start at once; a toaster that frees up starts the next line. */
  async makeOrder(items: readonly OrderItem[]): Promise<void> {
    const started = new Set<number>();
    const toasterOf = new Map<number, number>();
    const startNext = async (tid: number): Promise<void> => {
      const next = items.findIndex((it, i) => !started.has(i) && it.level !== 0);
      if (next < 0) return;
      started.add(next);
      toasterOf.set(next, tid);
      await this.startToast(items[next]!, tid);
    };
    await startNext(0);
    await startNext(1);
    for (let i = 0; i < items.length; i++) {
      const it = items[i]!;
      if (it.level !== 0 && !started.has(i)) {
        started.add(i);
        toasterOf.set(i, 0);
        await this.startToast(it, 0);
      }
      const tid = toasterOf.get(i) ?? 0;
      await this.assemble(it, tid, 2);
      await this.d.dragOnto('[data-src="landed"]', '#cust');
      await this.d.think(250);
      await this.shot('served');
      if (it.level !== 0) await startNext(tid);
    }
  }

  /** Play whole days: reply to each customer, make each toast, serve. Stops when the day closes. */
  async playDay(opts: { huhFirst?: boolean } = {}): Promise<DayStats> {
    const d = this.d;
    let asked = !opts.huhFirst;
    const closed = async (): Promise<boolean> => (await this.page.evaluate(() => window.__gtgt.day!.over));
    while (!(await closed())) {
      const c: Customer | null = await this.page.evaluate(() => (window.__gtgt.day!.customer?.state === 'talking' ? window.__gtgt.day!.customer : null));
      if (!c) {
        await this.page.waitForTimeout(150);
        continue;
      }
      if (c.items.length > 1) await this.shot('multi');
      await this.shot('counter');
      if (!asked) {
        asked = true;
        await d.tapOn('[data-reply="huh"]');
        await this.page.waitForTimeout(150);
        await this.shot('huh');
      }
      await d.tapOn('[data-reply="ok"]');
      await d.think(1000);
      await this.makeOrder(c.items);
    }
    return this.stats();
  }

  async stats(): Promise<DayStats> {
    return this.page.evaluate(() => {
      const day = window.__gtgt.day!;
      return { served: day.ledger.served, plates: day.ledger.plates, perfect: day.ledger.perfect, profit: day.result?.profit ?? 0, goalMet: day.result?.goalMet ?? false };
    });
  }
}
