// A player made of touch gestures. It reads the game's state only to know where things are and what was ordered.
import { RECIPES } from '../../src/game/content';
import type { Customer, Day, OrderItem } from '../../src/game/types';
import { Driver, line, type Pt } from './driver';

const W = 844;
const H = 390;
/** The empty strip of counter between the equipment and the plates. */
const STRIP = H * 0.48;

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
  private async waitFor(label: string, ready: (day: Day) => boolean, ms = 5000): Promise<void> {
    const started = Date.now();
    for (;;) {
      const day = await this.page.evaluate(() => window.__gtgt.day);
      if (day && ready(day)) return;
      if (Date.now() - started > ms) {
        await this.d.shot('missed-action');
        throw new Error(`Missed ${label}: ${JSON.stringify({ time: day?.t, tray: day?.tray.length, plates: day?.ledger.plates, customer: day?.customer?.state })}`);
      }
      await this.page.waitForTimeout(80);
    }
  }

  // view flips at the start of a transition. Wait until the room is actually visible.
  async room(view: 0 | 1): Promise<void> {
    await this.page.waitForFunction((v) => {
      return window.__gtgt.view === v && !window.__gtgt.moving();
    }, view, { timeout: 10000 });
  }

  private async kitchen(): Promise<void> {
    if ((await this.view()) === 0) await this.d.tapOn('#toKitchen');
    await this.room(1);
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

  /** Pan the kitchen counter until the thing sits in view, by dragging the empty strip between equipment and plates. */
  async show(name: string): Promise<void> {
    for (let i = 0; i < 5; i++) {
      const r = await this.d.boxOf(name);
      const cx = r.x + r.width / 2;
      if (r.x >= 0 && r.x + r.width <= W) return;
      const dx = Math.max(-W * 0.7, Math.min(W * 0.7, W / 2 - cx));
      const y = STRIP;
      await this.d.swipe([W / 2 - dx / 2, y], [W / 2 + dx / 2, y]);
      await this.page.waitForFunction(({ name, old }) => Math.abs(window.__gtgt.where(name)!.x - old) > 1,
        { name, old: r.x }, { timeout: 5000 });
    }
    throw new Error('Could not pan to ' + name);
  }

  /** Pan the kitchen counter all the way left, where the bread bin and the first plates are in reach together. */
  async panLeft(): Promise<void> {
    if ((await this.d.boxOf('bin')).x >= 0) return;
    await this.d.swipe([W * 0.15, STRIP], [W * 0.95, STRIP], 10);
    await this.page.waitForFunction(() => window.__gtgt.where('bin')!.x >= 0, null, { timeout: 5000 });
  }

  private async rubAll(slot: number): Promise<void> {
    const r = await this.d.boxOf(`slice${slot}`);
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
    await this.kitchen();
    await this.panLeft();
    await d.dragOnto('bin', `toaster${tid}`);
    await this.waitFor('bread load', day => day.toasters[tid]!.bread !== null);
    for (let turn = 0; turn < 2; turn++) {
      const dial = await this.page.evaluate((i) => window.__gtgt.day!.toasters[i]!.dial, tid);
      if (dial === it.level) break;
      await d.tapOnThing(`dial${tid}`);
      await this.waitFor('dial turn', day => day.toasters[tid]!.dial !== dial);
    }
    await this.waitFor('dial setting', day => day.toasters[tid]!.dial === it.level);
    const lv = await d.centerOf(`lever${tid}`);
    await d.swipe(lv, [lv[0], lv[1] + 45], 4);
    await this.waitFor('lever', day => day.toasters[tid]!.on);
    await this.shot('toasting');
  }

  /** Finish one plate from a started toaster (or soft bread): plate, spreads, egg, toppings, cut, and send it up. */
  async assemble(it: OrderItem, tid: number, slot: number): Promise<void> {
    const d = this.d;
    const r = RECIPES.find((x) => x.id === it.recipe)!;
    const egg = r.tops.includes('egg');
    await this.kitchen();
    if (egg) {
      await this.show('pan0');
      await d.dragOnto('carton', 'pan0');
      await this.waitFor('egg in pan', day => day.pans[0]!.egg !== null);
    }
    if (it.level === 0) {
      await this.panLeft();
      await d.dragOnto('bin', `slot${slot}`);
    } else {
      await this.show(`toaster${tid}`);
      await this.page.waitForFunction(i => window.__gtgt.day!.toasters[i]!.poppedAt !== null, tid, { timeout: 60000 });
      await this.shot('toaster');
      await d.dragOnto(`toast${tid}`, `slot${slot}`);
    }
    await this.waitFor('bread on plate', day => !!day.slots[slot]);
    for (const sp of r.spreads) {
      await this.show(`tub:${sp}`);
      await d.tapOnThing(`tub:${sp}`);
      await this.show(`slot${slot}`);
      await this.rubAll(slot);
      await this.waitFor('spread on toast', day => !!day.slots[slot]?.spreads.some(s => s.kind === sp && s.cells.length));
      await this.shot('spread');
    }
    if (egg) {
      await this.show(`slot${slot}`);
      await this.page.waitForFunction(() => (window.__gtgt.day!.pans[0]!.egg ?? 0) >= 8.5, null, { timeout: 60000 });
      await this.shot('egg');
      await d.dragOnto('panegg0', `slot${slot}`);
      await this.waitFor('egg on plate', day => day.slots[slot]?.egg != null);
    }
    for (const t of r.tops.filter((x) => x !== 'egg')) {
      await this.show(`tub:${t}`);
      await d.tapOnThing(`tub:${t}`);
      await this.show(`slot${slot}`);
      await d.tapOnThing(`slice${slot}`);
      await this.waitFor('topping', day => !!day.slots[slot]?.tops.includes(t));
    }
    await this.show('knife');
    await d.tapOnThing('knife');
    await this.show(`slot${slot}`);
    const [cx, cy] = await d.centerOf(`slice${slot}`);
    await d.swipe(...(it.cut === 'tri' ? ([[cx - 45, cy - 38], [cx + 45, cy + 38]] as const) : ([[cx, cy - 42], [cx, cy + 42]] as const)));
    await this.waitFor('correct cut', day => day.slots[slot]?.cut === it.cut);
    await this.shot('cut');
    const [px, py] = await d.centerOf(`plate${slot}`);
    await d.swipe([px, py], [px, H * 0.12], 8);
    await this.waitFor('tray arrival', day => !day.slots[slot] && day.tray.length === 1);
    await this.room(0);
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
      const before = (await this.stats()).plates;
      await this.d.dragOnto('landed0', 'cust');
      await this.waitFor(`delivery ${i + 1} of ${items.length}`, day =>
        day.ledger.plates === before + 1 && day.tray.length === 0);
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
      // An unaccepted order expires at closing, including during the bot's reaction delay.
      if (await this.page.evaluate(() => {
        const day = window.__gtgt.day!;
        return day.length - day.t < 0.7 && day.customer?.since == null;
      })) {
        await this.waitFor('closing', day => day.over, 10000);
        break;
      }
      if (c.items.length > 1) await this.shot('multi');
      await this.shot('counter');
      if (!asked) {
        asked = true;
        await d.tapOn('[data-reply="huh"]');
        await this.waitFor('clarification', day => !!day.customer?.askedHuh);
        await this.shot('huh');
      }
      await d.tapOn('[data-reply="ok"]');
      await this.waitFor('accepted order', day => day.customer?.state === 'waiting');
      await this.room(1);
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
