// A player made of touch gestures. It reads the game's state only to know where things are and what was ordered.
import { RECIPES } from '../../src/game/content';
import type { OrderItem } from '../../src/game/types';
import { Driver, type Pt } from './driver';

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
  private async shot(name: string): Promise<void> {
    if (!this.seen.has(name)) {
      this.seen.add(name);
      await this.d.shot(name);
    }
  }
  private async kitchen(): Promise<void> {
    if (await this.page.evaluate(() => window.__gtgt.view === 0)) await this.d.tapOn('#toKitchen');
    await this.d.room(1);
  }

  private async rubAll(slot: number): Promise<void> {
    const r = await this.d.boxOf(`slice${slot}`);
    const path: Pt[] = [];
    // Each pass covers two rows of the ten-row grid with the standard brush.
    for (let j = 0; j < 5; j++) {
      const y = r.y + r.height * ((j + 0.5) / 5);
      const xs = [r.x + r.width * 0.04, r.x + r.width * 0.96];
      if (j % 2) xs.reverse();
      // The game interpolates each stroke between its endpoints.
      path.push([xs[0]!, y], [xs[1]!, y]);
    }
    await this.d.gesture(path);
  }

  /** Load the whole order before using the shared dial and lever. */
  async startToast(it: OrderItem, count = 1): Promise<void> {
    const d = this.d;
    if (it.level === 0) return;
    await this.kitchen();
    for (let slot = 0; slot < count; slot++) {
      await d.dragOnto('bin', `toaster${slot}`);
      await this.page.waitForFunction(i => window.__gtgt.day!.toasters[i]!.bread !== null, slot);
    }
    const tid = 0;
    for (let turns = 0; turns < 2; turns++) {
      const dial = await this.page.evaluate(i => window.__gtgt.day!.toasters[i]!.dial, tid);
      if (dial === it.level) break;
      await d.tapOnThing(`dial${tid}`);
      await this.page.waitForFunction(({ tid, dial }) => window.__gtgt.day!.toasters[tid]!.dial !== dial, { tid, dial }, { timeout: 30_000 });
    }
    const lv = await d.centerOf(`lever${tid}`);
    await d.swipe(lv, [lv[0], lv[1] + 45], 1);
    await this.page.waitForFunction(i => window.__gtgt.day!.toasters[i]!.on, tid, { timeout: 30_000 });
    await this.shot('toasting');
  }

  /** Finish one plate from a started toaster (or soft bread): plate, spreads, egg, toppings, cut, and send it up. */
  async assemble(it: OrderItem, tid: number, slot: number): Promise<void> {
    const d = this.d;
    const r = RECIPES.find((x) => x.id === it.recipe)!;
    const egg = r.tops.includes('egg');
    await this.kitchen();
    if (egg) {
      await d.dragOnto('carton', 'pan0');
      await this.page.waitForFunction(() => window.__gtgt.day!.pans[0]!.egg !== null, undefined, { timeout: 30_000 });
    }
    if (it.level === 0) {
      await d.dragOnto('bin', `slot${slot}`);
    } else {
      await this.page.waitForFunction(i => window.__gtgt.day!.toasters[i]!.poppedAt !== null, tid, { timeout: 60_000 });
      await this.shot('toaster');
      await d.dragOnto(`toast${tid}`, `slot${slot}`);
    }
    await this.page.waitForFunction(i => !!window.__gtgt.day!.slots[i], slot, { timeout: 30_000 });
    for (const sp of r.spreads) {
      await d.tapOnThing(`tub:${sp}`);
      await this.page.waitForFunction(name => document.getElementById('hint')!.textContent!.toLowerCase().includes(name + ' picked'), sp, { timeout: 30_000 });
      await this.rubAll(slot);
      await this.page.waitForFunction(({ slot, sp }) =>
        window.__gtgt.day!.slots[slot]!.spreads.some(l => l.kind === sp && l.cells.length > 0),
        { slot, sp }, { timeout: 30_000 });
      await this.shot('spread');
    }
    if (egg) {
      await this.page.waitForFunction(() => (window.__gtgt.day!.pans[0]!.egg ?? 0) >= 8.5, undefined, { timeout: 60_000 });
      await this.shot('egg');
      await d.dragOnto('panegg0', `slot${slot}`);
    }
    for (const t of r.tops.filter((x) => x !== 'egg')) {
      await d.tapOnThing(`tub:${t}`);
      await d.tapOnThing(`slice${slot}`);
    }
    if (r.tops.length) {
      await this.page.waitForFunction(({ slot, tops }) => tops.every(t => window.__gtgt.day!.slots[slot]!.tops.includes(t)),
        { slot, tops: r.tops }, { timeout: 30_000 });
    }
    await d.tapOnThing('knife');
    await this.page.waitForFunction(() => document.getElementById('hint')!.textContent!.includes('Swipe across'), undefined, { timeout: 30_000 });
    const box = await d.boxOf(`slice${slot}`);
    const x = box.x + box.width / 2;
    const delta = it.cut === 'tri' ? box.width * .38 : 0;
    await d.swipe([x - delta, box.y + box.height * .12], [x + delta, box.y + box.height * .88], 3);
    await this.page.waitForFunction(({ slot, cut }) => window.__gtgt.day!.slots[slot]!.cut === cut, { slot, cut: it.cut }, { timeout: 30_000 });
    await this.shot('cut');
    const [px, py] = await d.centerOf(`plate${slot}`);
    await d.swipe([px, py], [px, py * .15], 1);
    await this.page.waitForFunction(i => !window.__gtgt.day!.slots[i] && !!window.__gtgt.where('landed0'), slot, { timeout: 30_000 });
    await d.room(0);
    await this.shot('landed');
  }

  /** A single round serves the order. Soft bread goes straight to a plate. */
  async makeOrder(items: readonly OrderItem[]): Promise<void> {
    if (!items.length) return;
    await this.startToast(items[0]!, items.length);
    for (let i = 0; i < items.length; i++) {
      await this.assemble(items[i]!, i, i);
      const before = await this.page.evaluate(() => window.__gtgt.day!.ledger.plates);
      // A missed drag leaves the plate on the tray. Only repeat while the
      // same order is still waiting and the ledger has not advanced.
      await this.d.dragOnto('landed0', 'cust');
      const missed = await this.page.evaluate(n => {
        const day = window.__gtgt.day!;
        return day.customer?.state === 'waiting' && day.tray.length === 1 && day.ledger.plates === n;
      }, before);
      if (missed) await this.d.dragOnto('landed0', 'cust');
      await this.page.waitForFunction(n => {
        const day = window.__gtgt.day!;
        return day.ledger.plates === n + 1 && day.tray.length === 0;
      }, before, { timeout: 30_000 });
      await this.shot('served');
    }
  }

  /** Play whole days: reply to each customer, make each toast, serve. Stops when the day closes. */
  async playDay(opts: { huhFirst?: boolean } = {}): Promise<DayStats> {
    const d = this.d;
    let asked = !opts.huhFirst;
    while (true) {
      await this.page.waitForFunction(() => {
        const day = window.__gtgt.day;
        return day && (day.over || day.customer?.state === 'talking');
      }, undefined, { timeout: 60_000 });
      const c = await this.page.evaluate(() => window.__gtgt.day!.over ? null : window.__gtgt.day!.customer);
      if (!c) break;
      if (c.items.length > 1) await this.shot('multi');
      await this.shot('counter');
      if (!asked) {
        asked = true;
        await d.tapOn('[data-reply="huh"]');
        await this.page.waitForFunction(() => window.__gtgt.day!.customer?.askedHuh, undefined, { timeout: 30_000 });
        await this.shot('huh');
      }
      await d.tapOn('[data-reply="ok"]');
      await d.room(1);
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
