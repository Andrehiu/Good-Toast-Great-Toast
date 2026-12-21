import { describe, expect, test } from 'vitest';
import { DAY_SECONDS, GOAL_BONUS, REGULARS } from './content';
import { newDay, tickDay, goalMet, patience } from './day';
import * as k from './kitchen';
import { newProgress, buy, menu, forSale, brushOf, dayLength } from './shop';
import { earnedRegular, rating, starsFor } from './reviews';
import { planFor } from './ramp';
import { riddleLine, plainLine, orderSize } from './orders';
import { COVER_CELLS, startSpread } from './plate';
import type { Day, Progress, Review } from './types';

const review = (stars: Review['stars'], weight: 1 | 2 = 1): Review => ({ animal: 'bunny', stars, text: '', day: 1, toasts: 1, weight });
const step = (d: Day, p: Progress, secs: number, dt: number): void => {
  for (let i = 0; i < Math.round(secs / dt); i++) tickDay(d, p, dt);
};

/** Serve whatever the customer asked for, perfectly, using model actions only. Returns false when nobody is waiting. */
function serveOrder(d: Day, p: Progress): boolean {
  const c = d.customer;
  if (!c) return false;
  if (c.state === 'talking') k.reply(d, 'ok');
  if (c.state !== 'waiting') return false;
  for (const it of c.items) {
    const slot = d.slots.findIndex((s) => s === null);
    k.breadToPlate(d, slot);
    const plate = d.slots[slot]!;
    const target = [0, 42, 53, 63][it.level]!;
    plate.doneness = target;
    const r = menu(p).find((x) => x.id === it.recipe)!;
    for (const sp of r.spreads) {
      const l = startSpread(plate, sp)!.layer;
      COVER_CELLS.forEach((_, i) => l.cells.push(i));
    }
    for (const t of r.tops) {
      if (t === 'egg') {
        plate.tops.push('egg');
        plate.egg = 10;
      } else plate.tops.push(t);
    }
    plate.cut = it.cut;
    k.sendUp(d, slot);
    k.serve(d, 0);
  }
  return true;
}

describe('customer queue', () => {
  function start(number: number) {
    const p = newProgress();
    p.day = number - 1;
    const d = newDay(p, { seed: 7 });
    tickDay(d, p, 1);
    return { d, p };
  }

  for (const number of [1, 2]) {
    test(`day ${number} stays at one customer through multiple arrivals`, () => {
      const { d, p } = start(number);
      for (let i = 0; i < 3; i++) {
        tickDay(d, p, 12);
        expect(d.customers).toHaveLength(1);
        expect(serveOrder(d, p)).toBe(true);
      }
    });
  }

  test('day 3 staggers two arrivals and either order can be served first', () => {
    const { d, p } = start(3);
    expect(d.customers).toHaveLength(1);
    const first = d.customer!;
    k.reply(d, 'ok', first);
    tickDay(d, p, d.nextCustomerAt - d.t);
    const second = d.customers[1]!;
    expect(k.reply(d, 'huh', second)).toBe(true);
    expect(first.askedHuh).toBe(false);
    expect(k.reply(d, 'ok', second)).toBe(true);
    tickDay(d, p, 10);
    expect(d.customers.map(c => c.state)).toEqual(['waiting', 'waiting']);
    expect(second.items).not.toBe(first.items);
    const before = structuredClone(first);
    const remaining = patience(d, first);
    for (const _ of second.items) {
      k.breadToPlate(d, 0);
      expect(k.serveFromSlot(d, 0, second)).not.toBeNull();
      expect(d.slots[0]).toBeNull();
      expect(d.tray).toHaveLength(0);
    }
    expect(second.state).toBe('leaving');
    expect(first).toEqual(before);
    expect(patience(d, first)).toBe(remaining);
    tickDay(d, p, 2);
    expect(d.customers).toEqual([first]);
    expect(d.ledger.served).toBe(1);
    tickDay(d, p, d.nextCustomerAt - d.t);
    expect(d.customers).toHaveLength(2);
    expect(d.customer).toBe(first);
  });

  test('a multi-plate order pays its entire bill once on completion', () => {
    const { d } = start(3);
    const first = d.customer!;
    first.items = [first.items[0]!, { ...first.items[0]! }];
    k.reply(d, 'ok');
    const servePlate = () => {
      k.breadToPlate(d, 0);
      k.sendUp(d, 0);
      return k.serve(d, 0)!.pay;
    };
    expect(servePlate()).toBe(0);
    const paid = servePlate();
    expect(paid).toBeGreaterThan(0);
    expect(paid).toBeCloseTo(d.ledger.prices + d.ledger.tips + d.ledger.special);
    expect(d.ledger.served).toBe(1);
  });

  test('a partial order times out unpaid while the other customer keeps waiting', () => {
    const { d, p } = start(3);
    const first = d.customer!;
    first.items.push({ ...first.items[0]! });
    first.patience = 15;
    k.reply(d, 'ok', first);
    k.breadToPlate(d, 0);
    k.sendUp(d, 0);
    expect(k.serve(d, 0, first)?.pay).toBe(0);
    tickDay(d, p, 10);
    const second = d.customers[1]!;
    k.reply(d, 'ok', second);
    tickDay(d, p, 5);
    expect(d.customers).toEqual([second]);
    expect(patience(d, second)).toBeCloseTo(1 - 5 / second.patience);
    expect(d.ledger.prices + d.ledger.tips + d.ledger.special).toBe(0);
    expect(d.ledger.served).toBe(0);
    expect(d.over).toBe(false);
    k.breadToPlate(d, 0);
    k.sendUp(d, 0);
    expect(k.serve(d, 0, first)).toBeNull();
    expect(d.tray).toHaveLength(1);
  });

  test('clearing the counter through the single-customer API permits immediate close', () => {
    const { d, p } = start(3);
    tickDay(d, p, 10);
    k.reply(d, 'ok');
    d.customer = null;
    tickDay(d, p, d.length - d.t);
    expect(d.customers).toHaveLength(0);
    expect(d.over).toBe(true);
  });

  test('closing clears unanswered orders and waits only until the final timeout', () => {
    const { d, p } = start(3);
    d.length = 20;
    tickDay(d, p, 10);
    const second = d.customers[1]!;
    second.patience = 12;
    k.reply(d, 'ok', second);
    tickDay(d, p, 9);
    expect(d.customers).toEqual([second]);
    expect(d.over).toBe(false);
    tickDay(d, p, 3);
    expect(d.customers).toHaveLength(0);
    expect(d.over).toBe(true);
    expect(d.ledger.served).toBe(0);
  });
});

describe('day', () => {
  test('the same seed gives the same day; another seed does not', () => {
    const run = (seed: number): string => {
      const p = newProgress();
      const d = newDay(p, { seed });
      const seen: string[] = [d.goal.text];
      for (let i = 0; i < 2000 && !d.over; i++) {
        tickDay(d, p, 0.1);
        if (!d.customer) continue;
        if (d.customer.state === 'talking') seen.push(d.customer.words);
        serveOrder(d, p);
      }
      return JSON.stringify([seen, d.ledger, d.reviews]);
    };
    expect(run(7)).toBe(run(7));
    expect(run(7)).not.toBe(run(8));
  });

  test('the day closes at 180 s with nothing left owing: everyone is served, nobody leaves unserved', () => {
    const p = newProgress();
    const d = newDay(p, { seed: 3 });
    let seen = 0;
    let last: unknown = null;
    for (let i = 0; i < 4000 && !d.over; i++) {
      tickDay(d, p, 0.1);
      if (d.customer && d.customer !== last) {
        last = d.customer;
        seen++;
      }
      serveOrder(d, p);
    }
    expect(d.over).toBe(true);
    expect(d.t).toBeGreaterThanOrEqual(DAY_SECONDS - 1e-6);
    expect(d.t).toBeLessThan(DAY_SECONDS + 10);
    expect(d.ledger.served).toBe(seen);
    expect(d.reviews).toHaveLength(seen);
    expect(d.result).not.toBeNull();
    expect(p.bank).toBeCloseTo(d.result!.profit, 2);
  });

  test('a patient customer stays past closing and can still be served', () => {
    const p = newProgress();
    const d = newDay(p, { seed: 5, length: 10 });
    step(d, p, 2, 0.1);
    k.reply(d, 'ok');
    step(d, p, 10, 1);
    expect(d.over).toBe(false);
    expect(d.customer?.state).toBe('waiting');
    serveOrder(d, p);
    step(d, p, 5, 0.1);
    expect(d.over).toBe(true);
  });

  test('an unanswered customer is sent home at closing', () => {
    const p = newProgress();
    const d = newDay(p, { seed: 5 });
    step(d, p, 190, 1);
    expect(d.over).toBe(true);
    expect(d.ledger.served).toBe(0);
  });

  test('one 1 s tick equals ten 0.1 s ticks over a scripted morning', () => {
    const play = (dt: number) => {
      const p = newProgress();
      const d = newDay(p, { seed: 11 });
      for (let s = 0; s < 70; s++) {
        if (s === 2) k.reply(d, 'ok');
        if (s === 3) {
          k.breadToToaster(d, 0);
          k.pullLeverDown(d, 0);
          k.eggToPan(d, 0);
        }
        step(d, p, 1, dt);
      }
      return d;
    };
    const a = play(1);
    const b = play(0.1);
    expect(a.toasters[0]!.bread).toBeCloseTo(b.toasters[0]!.bread!, 6);
    expect(a.pans[0]!.egg).toBeCloseTo(b.pans[0]!.egg!, 6);
    expect(a.customer?.words).toBe(b.customer?.words);
    expect(a.events.map((e) => e.type)).toEqual(b.events.map((e) => e.type));
  });

  test('orders have one or two toasts at one doneness; riddles start with a capital; "Huh?" gives the plain wording', () => {
    const p = newProgress();
    p.day = 9;
    const sizes = new Set<number>();
    for (let seed = 1; seed < 400; seed++) {
      const d = newDay({ ...p, day: 60, owned: [], regulars: [], reviews: [] }, { seed });
      d.nextCustomerAt = 0;
      tickDay(d, p, 0.1);
      const c = d.customer!;
      sizes.add(c.items.length);
      expect(new Set(c.items.map(item => item.level)).size).toBe(1);
      expect(c.words).not.toMatch(/(: |\. )[a-z]/);
      expect(c.words.length).toBeLessThan(330);
      expect(k.reply(d, 'huh')).toBe(true);
      expect(c.line).toBe(`Oh! I mean: ${plainLine(c.items)}`);
      expect(k.reply(d, 'huh')).toBe(false);
    }
    expect([...sizes].sort()).toEqual([1, 2]);
    const d = newDay(newProgress(), { seed: 2 });
    expect(riddleLine(d, [{ recipe: 'jam', level: 2, cut: 'tri', done: false }, { recipe: 'butter', level: 1, cut: 'rect', done: false }])).toMatch(/^Two toasts today! .*please\. And one for my friend: [A-Z]/);
  });

  test('the first customer of the first day orders one toast', () => {
    for (let s = 0; s < 50; s++) expect(orderSize({ rng: s }, null, planFor(1, newProgress()))).toBe(1);
  });

  test('goals: each kind is judged from the ledger', () => {
    const d = newDay(newProgress(), { seed: 1 });
    d.goal = { kind: 'nobin', n: 1, text: '' };
    expect(goalMet(d)).toBe(false);
    d.ledger.served = 1;
    expect(goalMet(d)).toBe(true);
    d.ledger.binned = 1;
    expect(goalMet(d)).toBe(false);
    d.goal = { kind: 'tips', n: 3, text: '' };
    d.ledger.tips = 3;
    expect(goalMet(d)).toBe(true);
  });

  test('ledger: profit = prices + tips - ingredients + goal bonus, banked at close', () => {
    const p = newProgress();
    const d = newDay(p, { seed: 4 });
    d.goal = { kind: 'served', n: 1, text: '' };
    step(d, p, 1.5, 0.1);
    serveOrder(d, p);
    step(d, p, 400, 1);
    const L = d.ledger;
    expect(d.result!.bonus).toBe(GOAL_BONUS);
    expect(d.result!.profit).toBeCloseTo(L.prices + L.tips - L.ingredients + GOAL_BONUS, 6);
    expect(L.ingredients).toBeGreaterThan(0);
  });
});

describe('reviews and regulars', () => {
  test('stars from mean pay; the rating counts the last 20, critics twice', () => {
    expect([1.4, 1.15, 0.9, 0.7, 0.2].map(starsFor)).toEqual([5, 4, 3, 2, 1]);
    expect(rating([])).toBeNull();
    expect(rating([review(5), review(3)])).toBe(4);
    expect(rating([review(5, 2), review(2)])).toBeCloseTo(4);
    expect(rating([...Array(20).fill(review(5)), review(1)])).toBe(5);
  });

  test('regulars need 5 reviews and the rating; only one arrives per day', () => {
    const none = Array(4).fill(review(5));
    expect(earnedRegular(none, [])).toBeNull();
    const great = Array(8).fill(review(5));
    expect(earnedRegular(great, [])).toBe('fox');
    expect(earnedRegular(great, ['fox'])).toBe('owl');
    expect(earnedRegular(great, ['fox', 'owl'])).toBe('panda');
    expect(earnedRegular(great, ['fox', 'owl', 'panda'])).toBeNull();
    const p = newProgress();
    p.reviews = great;
    expect(newDay(p, { seed: 1 }).newRegular).toBe('fox');
    expect(p.regulars).toEqual(['fox']);
    expect(newDay(p, { seed: 1 }).newRegular).toBe('owl');
    expect(p.regulars).toEqual(['fox', 'owl']);
    expect(REGULARS.map((g) => g.id)).toEqual(['fox', 'owl', 'panda']);
  });

  test('owl always orders two toasts', () => {
    for (let s = 0; s < 40; s++) expect(orderSize({ rng: s }, 'owl', planFor(5, newProgress()))).toBe(2);
  });
});

describe('shop', () => {
  test('cannot buy without coins; each item buys once; effects apply', () => {
    const p = newProgress();
    expect(buy(p, 'knife')).toBe(false);
    p.bank = 100;
    expect(buy(p, 'knife')).toBe(true);
    expect(buy(p, 'knife')).toBe(false);
    expect(p.bank).toBe(80);
    expect(brushOf(p)).toBeGreaterThan(brushOf(newProgress()));
    buy(p, 'hours');
    expect(dayLength(p)).toBe(216);
    expect(newDay(p, { seed: 1 }).length).toBe(216);
    buy(p, 'pan2');
    expect(newDay(p, { seed: 1 }).pans).toHaveLength(2);
    expect(newDay(newProgress(), { seed: 1 }).pans).toHaveLength(1);
    expect(forSale(p).map((x) => x.id)).toEqual(['cheesy', 'eggcheese', 'avoegg', 'chairs']);
  });

  test('recipes only appear once unlocked', () => {
    const p = newProgress();
    p.bank = 20;
    expect(menu(p).map((r) => r.id)).toEqual(['butter', 'jam', 'sunny']);
    buy(p, 'cheesy');
    expect(menu(p).map((r) => r.id)).toContain('cheesy');
    expect(menu(p).map((r) => r.id)).not.toContain('avoegg');
    const seen = new Set<string>();
    for (let s = 0; s < 300; s++) {
      const d = newDay({ ...p, owned: [...p.owned], day: 5 }, { seed: s });
      d.nextCustomerAt = 0;
      tickDay(d, p, 0.1);
      d.customer!.items.forEach((it) => seen.add(it.recipe));
    }
    expect([...seen].sort()).toEqual(['butter', 'cheesy', 'jam', 'sunny']);
  });
});

describe('perf', () => {
  test('tick: 10,000 frames with 4 toasters, 4 plates and a customer stays under 1 ms per frame', () => {
    const p = newProgress();
    const d = newDay(p, { seed: 9 });
    for (let i = 0; i < 2; i++) d.toasters.push({ ...d.toasters[0]! });
    d.pans.push({ egg: 0 });
    for (const t of d.toasters) {
      t.bread = 0;
      t.on = true;
    }
    for (let i = 0; i < 4; i++) {
      d.slots[i] = { doneness: 50, spreads: [], tops: [], egg: null, cut: null };
    }
    d.length = 1e9;
    const t0 = performance.now();
    for (let i = 0; i < 10000; i++) {
      tickDay(d, p, 1 / 60);
      if (i % 300 === 0) for (const t of d.toasters) { t.on = true; t.bread = 0; }
      d.events.length = 0;
    }
    const per = (performance.now() - t0) / 10000;
    console.log(`tick: ${(per * 1000).toFixed(2)} us per frame`);
    expect(per).toBeLessThan(1);
  });
});

describe('two-slot toaster', () => {
  test('both slots follow one dial, pop together and ring once', () => {
    const p = newProgress();
    const day = newDay(p, { seed: 9 });
    expect(day.toasters).toHaveLength(2);
    expect(k.pullLeverDown(day, 0)).toBe(false);
    expect(k.turnDial(day, 0)).toBe(true);
    for (const i of [0, 1]) expect(k.breadToToaster(day, i)).toBe(true);
    expect(k.pullLeverDown(day, 0)).toBe(true);
    tickDay(day, p, 6.9);
    expect(day.toasters.every(t => t.on && t.dial === 3)).toBe(true);
    tickDay(day, p, 0.2);
    for (const slot of day.toasters) {
      expect(slot.poppedAt).toBeCloseTo(7);
      expect(slot.bread).toBe(63);
      expect(slot.on).toBe(false);
    }
    expect(day.events.filter(e => e.type === 'ding')).toHaveLength(1);
  });

  test('right slot alone locks loading and dial until the lever is lifted', () => {
    const p = newProgress();
    const day = newDay(p, { seed: 1 });
    k.breadToToaster(day, 1);
    k.pullLeverDown(day, 0);
    const cost = day.ledger.ingredients;
    expect(k.breadToToaster(day, 0)).toBe(false);
    expect(day.ledger.ingredients).toBe(cost);
    expect(k.turnDial(day, 0)).toBe(false);
    tickDay(day, p, 2);
    expect(k.pushLeverUp(day, 0)).toBe(true);
    expect(day.toasters[1]!.bread).toBe(18);
    expect(k.breadToToaster(day, 0)).toBe(true);
    k.pullLeverDown(day, 0);
    tickDay(day, p, 6);
    expect(day.toasters[0]!.poppedAt).toBe(day.toasters[1]!.poppedAt);
    expect(day.toasters.map(t => t.bread)).toEqual([53, 53]);
  });
});
