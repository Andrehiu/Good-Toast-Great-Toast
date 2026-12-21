// Everything the player does, as functions on the Day. Each returns whether it worked, so the screen can bounce a refused drop.
import { TRAY_MAX, recipe } from './content';
import { SPECIAL_BONUS } from './ramp';
import { charge, patience, reactionLine } from './day';
import { plainLine } from './orders';
import { addEgg, addTopping, cutPlate, newPlate, paintStroke, startSpread, dropEmptyLayer, smashAvocado, grateCheese } from './plate';
import { putEgg, takeEgg } from './pan';
import { writeReview } from './reviews';
import { scorePlate } from './grade';
import { cycleDial, emptyToaster, leverDown, leverUp, loadBread } from './toaster';
import type { Cut, Day, Grade, Plate, Spread, SpreadLayer, Topping } from './types';

const free = (day: Day, slot: number): boolean => day.slots[slot] === null;

// ---- toaster ----
export function breadToToaster(day: Day, i: number): boolean {
  const t = day.toasters[i];
  if (!t || day.toasters.some(slot => slot.on) || !loadBread(t)) return false;
  charge(day, 'bread');
  return true;
}
export function turnDial(day: Day, i: number): boolean {
  if (!day.toasters[i] || day.toasters.some(t => t.on)) return false;
  day.toasters.forEach(cycleDial);
  return true;
}
export function pullLeverDown(day: Day, i: number): boolean {
  if (!day.toasters[i] || day.toasters.some(t => t.on)) return false;
  const loaded = day.toasters.filter(t => t.bread !== null);
  loaded.forEach(leverDown);
  return loaded.length > 0;
}
export function pushLeverUp(day: Day, i: number): boolean {
  if (!day.toasters[i]) return false;
  const active = day.toasters.filter(t => t.on);
  active.forEach((t, n) => leverUp(t, day.t, 0, n === 0 ? day.events : []));
  return active.length > 0;
}

export function toastToPlate(day: Day, i: number, slot: number): boolean {
  const t = day.toasters[i];
  if (!t || t.bread === null || t.on || !free(day, slot)) return false;
  day.slots[slot] = newPlate(emptyToaster(t)!);
  return true;
}
// Loose bread is charged only when used. A deliberate discard uses one slice.
export function binBread(day: Day): void {
  charge(day, 'bread');
  day.ledger.binned += 1;
}

export function binToast(day: Day, i: number): boolean {
  const t = day.toasters[i];
  if (!t || t.bread === null || t.on) return false;
  emptyToaster(t);
  day.ledger.binned += 1;
  return true;
}

// ---- plates ----
export function breadToPlate(day: Day, slot: number): boolean {
  if (!free(day, slot)) return false;
  day.slots[slot] = newPlate(0);
  charge(day, 'bread');
  return true;
}
export function movePlate(day: Day, from: number, to: number): boolean {
  if (from === to || day.slots[from] === null || !free(day, to)) return false;
  day.slots[to] = day.slots[from]!;
  day.slots[from] = null;
  return true;
}
export function binPlate(day: Day, slot: number): boolean {
  if (free(day, slot)) return false;
  day.slots[slot] = null;
  day.ledger.binned += 1;
  return true;
}
export function sendUp(day: Day, slot: number): boolean {
  const p = day.slots[slot];
  if (!p) return false;
  if (day.tray.length >= TRAY_MAX) {
    day.events.push({ type: 'trayFull' });
    return false;
  }
  day.tray.push(p);
  day.slots[slot] = null;
  return true;
}

// ---- eggs ----
export function eggToPan(day: Day, pan: number): boolean {
  const p = day.pans[pan];
  if (!p || !putEgg(p)) return false;
  charge(day, 'egg');
  return true;
}
export function panEggToPlate(day: Day, pan: number, slot: number): boolean {
  const p = day.pans[pan];
  const plate = day.slots[slot];
  if (!p || p.egg === null || !plate || plate.cut || plate.tops.includes('egg')) return false;
  addEgg(plate, takeEgg(p)!);
  return true;
}
export function binPanEgg(day: Day, pan: number): boolean {
  const p = day.pans[pan];
  if (!p || p.egg === null) return false;
  takeEgg(p);
  day.ledger.binned += 1;
  return true;
}

// ---- spread, toppings, cut ----
/** First touch of a spread on a plate; charges the ingredient once per plate. */
export function beginSpread(day: Day, slot: number, kind: Spread): SpreadLayer | null {
  const plate = day.slots[slot];
  const started = plate && startSpread(plate, kind);
  if (!started) return null;
  if (started.fresh) charge(day, kind);
  return started.layer;
}
/** Rub from one point to the next; returns the layer's coverage percent. */
export const rub = (layer: SpreadLayer, from: readonly [number, number], to: readonly [number, number], brush: number): number => paintStroke(layer, from, to, brush);
export function abandonSpread(day: Day, slot: number, layer: SpreadLayer): void {
  const plate = day.slots[slot];
  if (plate) dropEmptyLayer(plate, layer);
}
export function topping(day: Day, slot: number, kind: Topping): boolean {
  const plate = day.slots[slot];
  if (!plate || !addTopping(plate, kind)) return false;
  charge(day, kind);
  return true;
}
export function cut(day: Day, slot: number, dx: number, dy: number): Cut | null {
  const plate = day.slots[slot];
  return plate ? cutPlate(plate, dx, dy) : null;
}

export function smash(day: Day, slot: number): number | null {
  const plate = day.slots[slot];
  const result = plate && smashAvocado(plate);
  if (!result) return null;
  if (result.fresh) charge(day, 'avocado');
  return result.taps;
}

export function grate(day: Day, slot: number, dx: number, dy: number): number | null {
  const plate = day.slots[slot];
  const result = plate && grateCheese(plate, dx, dy);
  if (!result) return null;
  if (result.fresh) charge(day, 'cheese');
  return result.density;
}

// ---- customer ----
export function reply(day: Day, kind: 'ok' | 'huh', c = day.customer): boolean {
  if (!c || !day.customers.includes(c) || c.state !== 'talking') return false;
  if (c.since === null) c.since = day.t;
  if (kind === 'huh') {
    if (c.askedHuh) return false;
    c.askedHuh = true;
    c.line = `Oh! I mean: ${plainLine(c.items)}`;
  } else {
    c.state = 'waiting';
  }
  return true;
}

export interface Served {
  pay: number;
  /** Plate score as a share of the price; below 0.9 the screen shows it as a miss. */
  mult: number;
  grade: Grade;
  perfect: boolean;
}

/** Hand tray plate `index` to the customer. It goes to the order line it fits best. */
export function serve(day: Day, index: number, c = day.customer): Served | null {
  const plate = day.tray[index];
  if (!c || !day.customers.includes(c) || c.state !== 'waiting' || !plate) return null;
  return scoreAndServe(day, plate, c, () => day.tray.splice(index, 1));
}

/** Serve straight from the worktop, without using the legacy tray. */
export function serveFromSlot(day: Day, slot: number, c = day.customer): Served | null {
  const plate = day.slots[slot];
  if (!c || !day.customers.includes(c) || c.state !== 'waiting' || !plate) return null;
  return scoreAndServe(day, plate, c, () => { day.slots[slot] = null; });
}
function scoreAndServe(day: Day, plate: Plate, c: NonNullable<Day['customer']>, consume: () => void): Served {
  const left = c.items.filter((it) => !it.done);
  const f = patience(day, c);
  const best = left
    .map((item) => ({ item, ...scorePlate(plate, item, f, c.regular) }))
    .sort((a, b) => b.mult - a.mult)[0]!;
  best.item.done = true;
  consume();
  const price = recipe(best.item.recipe).price;
  c.bill.prices += price;
  c.bill.tips += best.pay - price;
  const extra = best.item.recipe === day.special ? best.pay * SPECIAL_BONUS : 0;
  c.bill.special += extra;
  day.ledger.plates += 1;
  if (best.perfect) day.ledger.perfect += 1;
  c.mults.push(best.mult);
  c.issues.push(...best.issues);
  const pay = left.length === 1 ? c.bill.prices + c.bill.tips + c.bill.special : 0;
  day.events.push({ type: 'served', grade: best.grade, perfect: best.perfect, pay });

  if (left.length === 1) {
    const mean = c.mults.reduce((a, b) => a + b, 0) / c.mults.length;
    day.ledger.prices += c.bill.prices;
    day.ledger.tips += c.bill.tips;
    day.ledger.special += c.bill.special;
    day.ledger.served += 1;
    c.state = 'leaving';
    c.reaction = mean >= 1.2 ? 'happy' : mean >= 0.9 ? 'ok' : 'sad';
    c.line = reactionLine(day, c.reaction);
    c.leaveAt = day.t + 1.8;
    const review = writeReview(day, c, mean, day.number);
    day.reviews.push(review);
    day.events.push({ type: 'review', review });
  }
  return { pay, mult: best.mult, grade: best.grade, perfect: best.perfect };
}
