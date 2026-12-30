// Pointer input: taps, drags and swipes become model actions. One gesture is active at a time.
// Pointers arrive in screen pixels; things are found with the stage's hit regions, which follow the camera.
import type { Container } from 'pixi.js';
import { hatchCustomer, highlightCustomer } from './hatch';
import * as k from '../game/kitchen';
import { AVOCADO_TAPS, CHEESE_HALF, coverage } from '../game/plate';
import type { Issue, SpreadLayer } from '../game/types';
import { openBook, openReviews, openTicket } from './screens';
import { binnable, distanceToBox, isTap, knifeStroke, knifeSwipe, leverSwipe, plateTouch, toUnit, type DragKind, type Pt } from './gestures';
import { $, currentDay, popupOpen, ui } from './state';
import { float, renderCounter, renderHud, renderTools } from './render';
import { dropAt, hit, names, where } from './stage';
import { openTrash, cutFx, drawHot, ghostFor, moveGhost, settleGhost, plateView, brushRadius } from './views';
import { Loop, sfx } from './sound';
import { streak } from './pitch';
import { serveRefusal, serveText } from './serveText';
import { buzz } from './haptics';
import { eggStage } from '../game/pan';
import type { SoundName } from '../art/sfx';
import { EASE, reducedMotion, tween } from '../art/pixi/fx';

const feedback: Record<Issue, string> = {
  burnt: 'Burnt', pale: 'Too pale', dark: 'Too dark', toasted: 'Wanted soft bread',
  spread: 'Check spread', patchy: 'Patchy spread', runny: 'Runny egg', eggburnt: 'Overdone egg',
  tops: 'Check toppings', cut: 'Wrong cut', slow: 'Long wait',
};
type Extra = { tid?: number; pan?: number; from?: number; down?: { x: number; y: number; t: number } };
type Gesture =
  | ({ type: 'drag'; kind: DragKind; ghost: Container; dim: Container | null; x: number; y: number; origin: Pt } & Extra)
  | { type: 'lever'; i: number; y: number }
  | { type: 'rub'; costBefore: number; slot: number; layer: SpreadLayer; last: Pt | null; prior: number; cells0: number[]; stroke: [number, number][] }
  | { type: 'grate'; slot: number; last: Pt; before: number | undefined; hadCheese: boolean; cost: number }
  | { type: 'cut'; slot: number; x: number; y: number }
  | { type: 'pan'; x: number; y: number };

let G: Gesture | null = null;
let owner: number | null = null;
function pan(e: PointerEvent): void {
  G = { type: 'pan', x: e.clientX, y: e.clientY };
}
const scrape = new Loop('scrape', 0.35);

export const dragging = (): boolean => G?.type === 'drag';
export const dragX = (): number => (G?.type === 'drag' ? G.x : -1);

const idx = (name: string | null): number => (name ? Number(name.replace(/\D/g, '')) : -1);
const SLOTS = ['plate0', 'plate1', 'plate2', 'plate3', 'plate4', 'plate5'];

function startDrag(e: PointerEvent, kind: DragKind, ghost: Container, dim: Container | null, extra: Extra = {}): void {
  G = { type: 'drag', kind, ghost, dim, x: e.clientX, y: e.clientY, origin: [e.clientX, e.clientY], ...extra };
  if (dim) dim.alpha = 0.25;
  if (binnable(kind)) {
    $('hint').style.visibility = 'hidden';
  }
  moveDrag(e);
}

function moveDrag(e: PointerEvent): void {
  if (G?.type !== 'drag') return;
  G.x = e.clientX;
  G.y = e.clientY;
  // Move the artwork out from under the thumb. The fingertip remains the drop point.
  moveGhost(G.ghost, e.clientX, e.clientY, e.pointerType === 'touch');
  highlightDrop(G);
}

function highlightDrop(g: Extract<Gesture, { type: 'drag' }>): void {
  const bin = binnable(g.kind) && !!hit(['trash'], g.x, g.y);
  openTrash(bin);
  const target = bin ? null : dropAt(g.kind, g.x, g.y);
  const customer = target?.startsWith('cust');
  highlightCustomer(customer ? target ?? undefined : undefined);
  drawHot(target && !customer ? where(target) : null);
}

function endDrag(g: Extract<Gesture, { type: 'drag' }>, target: string | null | undefined, refused = false): void {
  $('hint').style.visibility = '';
  settleGhost(g.ghost, target);
  if (refused && !reducedMotion()) {
    void tween(160, (t) => {
      if (!g.ghost.destroyed) g.ghost.rotation = Math.sin(t * 4 * Math.PI) * (1 - t) * .23;
    }, EASE.linear);
  }
  openTrash(false);
  highlightCustomer();
  if (g.dim) g.dim.alpha = 1;
  drawHot(null);
}

function dropReason(kind: DragKind, x: number, y: number): string {
  const day = currentDay();
  const slot = hit(names('slot'), x, y);
  const plate = slot ? day.slots[idx(slot)] : null;
  const customer = hit(['cust0', 'cust1'], x, y);
  switch (kind) {
    case 'egg':
      return hit(['pan0', 'pan1'], x, y) ? 'Pan is full' : 'Drop the egg into a pan';
    case 'panegg':
      if (plate?.cut) return 'Add egg before cutting';
      if (plate?.tops.includes('egg')) return 'This plate already has egg';
      return slot ? 'Put bread on the plate first' : 'Drop the egg onto bread';
    case 'bread':
      if (hit(names('toaster'), x, y)) return day.toasters.some(t => t.on) ? 'Toaster is running' : 'Toaster slot is full';
      return plate ? 'Plate spot is full' : 'Drop onto a plate spot or toaster';
    case 'plate':
      if (customer) return serveRefusal(hatchCustomer(idx(customer))?.state);
      return plate ? 'Plate spot is full' : 'Drop at a plate spot or customer';
    default:
      return plate ? 'Plate spot is full' : 'Drop onto an empty plate spot';
  }
}

/** The pointer in the 0..1 square of the toast on a slot. */
const unit = (e: PointerEvent, slot: number): [number, number] => {
  const r = where(`slice${slot}`);
  return r ? toUnit([e.clientX, e.clientY], { left: r.x, top: r.y, width: r.width, height: r.height }) : [0, 0];
};

function onDown(e: PointerEvent): void {
  if (!ui.day || ui.day.over || popupOpen() || matchMedia('(orientation: portrait)').matches) return;
  const day = ui.day;
  const t = e.target as HTMLElement;
  if (t.closest?.('#mute')) return;
  if (t.closest?.('[data-book]')) {
    openBook();
    sfx('page');
    return;
  }
  const detail = t.closest<HTMLElement>('[data-order-seat]');
  if (detail || t.closest?.('#ticket')) {
    openTicket(detail ? hatchCustomer(Number(detail.dataset.orderSeat)) : undefined);
    if ($('tk').style.display === 'grid') sfx('page');
    return;
  }
  if (t.closest?.('#stars')) {
    openReviews();
    sfx('page');
    return;
  }
  const rp = t.closest?.<HTMLElement>('[data-reply]');
  if (rp) {
    const c = hatchCustomer(Number(rp.dataset.seat));
    if (c && k.reply(day, rp.dataset.reply === 'huh' ? 'huh' : 'ok', c)) sfx('button');
    renderCounter();
    renderHud();
    return;
  }
  if (t.closest('#hatch')) return;
  const { clientX: x, clientY: y } = e;
  const dial = hit(names('dial'), x, y);
  if (dial) {
    if (k.turnDial(day, idx(dial))) {
      sfx('tick');
      buzz('dial');
    } else {
      sfx('refuse');
      buzz('refuse');
      float(x, innerHeight * .54, 'Lift the lever first');
    }
    return;
  }
  const lever = hit(names('lever'), x, y);
  if (lever) {
    G = { type: 'lever', i: idx(lever), y };
    return;
  }
  const tool = hit([...names('tub:'), 'knife'], x, y);
  if (tool) {
    const name = tool === 'knife' ? 'knife' : tool.slice(4);
    const same = ui.tool && (ui.tool.kind === 'knife' ? 'knife' : ui.tool.name) === name;
    ui.tool = same ? null : name === 'knife' ? { kind: 'knife' } : name === 'cheese' ? { kind: 'top', name } : ({ kind: 'spread', name } as typeof ui.tool);
    sfx('button', { pitch: same ? .8 : 1.15, volume: .65 });
    renderTools();
    return;
  }
  const pl = hit(SLOTS, x, y);
  if (pl) {
    const slot = idx(pl);
    const plate = day.slots[slot]!;
    const T = ui.tool;
    const slice = where(`slice${slot}`);
    const touch = plateTouch(T?.kind ?? null, !!plate.cut, slice ? distanceToBox(x, y, slice) : Infinity);
    if (touch === 'cut') {
      G = { type: 'cut', slot, x, y };
      return;
    }
    if (T && touch === 'use') {
      if (T.kind === 'spread' && T.name === 'avocado') {
        const taps = k.smash(day, slot);
        if (taps !== null) {
          sfx('plop');
          plateView(plate)?.sync();
          if (taps === AVOCADO_TAPS) {
            float(x, y - 36, 'Smooth!');
            ui.tool = null;
            renderTools();
          }
          renderHud();
        }
        return;
      }
      if (T.kind === 'spread') {
        const costBefore = day.ledger.ingredients;
        const layer = k.beginSpread(day, slot, T.name);
        if (layer) {
          const pt = unit(e, slot);
          const stroke: [number, number][] = [pt];
          const prior = ui.strokes.get(layer) ?? [];
          ui.strokes.set(layer, [...prior, stroke]);
          G = { type: 'rub', costBefore, slot, layer, last: pt, prior: prior.length, cells0: layer.cells.slice(), stroke };
          k.rub(layer, pt, pt, brushRadius());
          plateView(plate)?.sync();
          scrape.set(true);
          renderHud();
        }
        return;
      }
      if (T.kind === 'top') {
        G = { type: 'grate', slot, last: unit(e, slot), before: plate.grated, hadCheese: plate.tops.includes('cheese'), cost: day.ledger.ingredients };
        return;
      }
    }
    const view = plateView(plate);
    startDrag(e, 'plate', ghostFor('plate', plate), view ?? null, { from: slot });
    return;
  }
  const toast = hit(['toast0', 'toast1'], x, y);
  if (toast) {
    const tid = idx(toast);
    startDrag(e, 'toast', ghostFor('toast', undefined, day.toasters[tid]!.bread ?? 0), null, { tid });
    return;
  }
  const down = { x, y, t: e.timeStamp };
  if (hit(['bin'], x, y)) return startDrag(e, 'bread', ghostFor('bread'), null, { down });
  if (hit(['carton'], x, y)) return startDrag(e, 'egg', ghostFor('egg'), null, { down });
  const pe = hit(['panegg0', 'panegg1'], x, y);
  if (pe) {
    const pan = idx(pe);
    const stage = eggStage(day.pans[pan]!.egg ?? 0);
    return startDrag(e, 'panegg', ghostFor('panegg', undefined, 0, `egg-${stage === 'runny' ? 'frying' : stage}`), null, { pan });
  }
  pan(e);
}

function onMove(e: PointerEvent): void {
  if (!G || !ui.day) return;
  if (G.type === 'drag') moveDrag(e);
  else if (G.type === 'grate') {
    const box = where('slice' + G.slot);
    const plate = ui.day.slots[G.slot];
    if (!box || !plate || distanceToBox(e.clientX, e.clientY, box) > 14) return;
    const next = unit(e, G.slot);
    const dx = next[0] - G.last[0], dy = next[1] - G.last[1];
    if (Math.hypot(dx, dy) < 0.03) return;
    G.last = next;
    const before = plate.grated ?? 0;
    const density = k.grate(ui.day, G.slot, dx, dy);
    if (density !== null) {
      plateView(plate)?.sync();
      if (before < CHEESE_HALF && density >= CHEESE_HALF) float(e.clientX, e.clientY - 38, 'Grated!');
      renderHud();
    }
  }
  else if (G.type === 'cut') {
    const { slot, x, y } = G;
    const box = where(`slice${slot}`);
    if (!box) return;
    const stroke = knifeStroke([x, y], [e.clientX, e.clientY], box);
    if (!stroke) return;
    const [[startX, startY], [endX, endY]] = stroke;
    const shape = knifeSwipe(endX - startX, endY - startY, box.width, box.height);
    // Give the model a canonical vector so its older angle threshold cannot override this gesture.
    if (shape !== 'short' && k.cut(ui.day, slot, 1, shape === 'tri' ? 1 : 0)) {
      G = null;
      sfx('crunch');
      cutFx(startX, startY, endX, endY);
      float(x, y - 30, 'Cut!');
      ui.tool = null;
      renderTools();
    }
  }
  else if (G.type === 'rub' && ui.tool) {
    const plate = ui.day.slots[G.slot];
    if (!plate) return;
    const box = where(`slice${G.slot}`);
    if (!box || distanceToBox(e.clientX, e.clientY, box) > 30) {
      G.last = null;
      return;
    }
    const pt = unit(e, G.slot);
    if (!G.last) {
      // Re-entering after leaving the brush margin must not paint across the gap.
      G.stroke = [];
      ui.strokes.get(G.layer)!.push(G.stroke);
      G.last = pt;
    } else if (Math.hypot(pt[0] - G.last[0], pt[1] - G.last[1]) < 0.03) return;
    const before = coverage(G.layer);
    const cov = k.rub(G.layer, G.last, pt, brushRadius());
    plateView(plate)?.rub(G.last, pt);
    G.stroke.push(pt as [number, number]);
    G.last = pt;
    if (before < 80 && cov >= 80) {
      sfx('tick');
      float(e.clientX, e.clientY - 42, 'Covered ✓', false, where(`plate${G.slot}`) ?? box);
    }

  }
}

function onCancel(): void {
  const g = G;
  G = null;
  scrape.set(false);
  if (g?.type === 'drag') endDrag(g, null);
  if (g?.type === 'grate' && ui.day) {
    const plate = ui.day.slots[g.slot];
    if (!plate) return;
    if (g.before === undefined) delete plate.grated;
    else plate.grated = g.before;
    if (!g.hadCheese) plate.tops = plate.tops.filter(t => t !== 'cheese');
    ui.day.ledger.ingredients = g.cost;
    plateView(plate)?.sync();
    renderHud();
  }
  if (g?.type === 'rub' && ui.day) {
    ui.tool = { kind: 'spread', name: g.layer.kind };
    renderTools();
    const plate = ui.day.slots[g.slot];
    if (!plate?.spreads.includes(g.layer)) return;
    g.layer.cells = g.cells0;
    ui.strokes.set(g.layer, (ui.strokes.get(g.layer) ?? []).slice(0, g.prior));
    k.abandonSpread(ui.day, g.slot, g.layer);
    ui.day.ledger.ingredients = g.costBefore;
    plateView(plate)?.sync(true);
    renderHud();
  }
}

function onUp(e: PointerEvent): void {
  if (!G || !ui.day) return;
  if (G.type === 'cut') {
    onMove(e);
    if (G) float(e.clientX, e.clientY - 30, 'Swipe all the way across', true);
    G = null;
    return;
  }
  const g = G;
  G = null;
  const day = ui.day;
  scrape.set(false);
  if (g.type === 'pan') {
    const dx = e.clientX - g.x;
    if (Math.hypot(dx, e.clientY - g.y) < 8 && ui.tool) {
      ui.tool = null;
      sfx('button', { pitch: .8, volume: .65 });
      renderTools();
    }
    return;
  }
  if (g.type === 'grate') {
    if ((day.slots[g.slot]?.grated ?? 0) >= CHEESE_HALF) {
      ui.tool = null;
      renderTools();
    }
    return;
  }
  if (g.type === 'lever') {
    const dir = leverSwipe(e.clientY - g.y);
    const toaster = day.toasters.find(t => t.on) ?? day.toasters.find(t => t.bread !== null) ?? day.toasters[g.i]!;
    if (dir === 'down' && k.pullLeverDown(day, g.i)) {
      sfx('lever');
      buzz('lever');
    } else if (dir === 'up' && k.pushLeverUp(day, g.i)) {
      sfx('pop');
      buzz('pop');
    } else {
      sfx('refuse');
      buzz('refuse');
      float(e.clientX, innerHeight * .54, toaster.bread === null ? 'Add bread first' : toaster.on ? 'Lift to pop' : 'Pull down to toast');
    }
    return;
  }
  if (g.type !== 'drag') return;
  if (g.down && isTap(Math.hypot(e.clientX - g.down.x, e.clientY - g.down.y), e.timeStamp - g.down.t)
    && hit([g.kind === 'bread' ? 'bin' : 'carton'], e.clientX, e.clientY)) {
    tapSend(g, day, e);
    renderHud();
    return;
  }
  const bin = binnable(g.kind) && !!hit(['trash'], e.clientX, e.clientY);
  const drop = dropAt(g.kind, e.clientX, e.clientY);
  let sound: SoundName | undefined;
  let coinPitch = 1;
  switch (g.kind) {
    case 'egg':
      if (drop?.startsWith('pan') && k.eggToPan(day, idx(drop))) sound = 'crack';
      break;
    case 'panegg':
      if (bin) {
        if (k.binPanEgg(day, g.pan!)) sound = 'bin';
      } else if (drop?.startsWith('slot') && k.panEggToPlate(day, g.pan!, idx(drop))) sound = 'plop';
      break;
    case 'bread':
      if (bin) {
        k.binBread(day);
        sound = 'bin';
      } else if ((drop?.startsWith('slot') && k.breadToPlate(day, idx(drop))) || (drop?.startsWith('toaster') && k.breadToToaster(day, idx(drop)))) sound = 'plop';
      break;
    case 'toast':
      if (bin) {
        if (k.binToast(day, g.tid!)) sound = 'bin';
      } else if (drop?.startsWith('slot') && k.toastToPlate(day, g.tid!, idx(drop))) sound = 'plop';
      break;
    case 'plate': {
      if (bin) {
        if (k.binPlate(day, g.from!)) sound = 'bin';
      } else {
        const to = drop?.startsWith('slot') ? idx(drop) : -1;
        if (to >= 0 && to !== g.from && k.movePlate(day, g.from!, to)) sound = 'clink';
        else if (drop?.startsWith('cust')) {
          const c = hatchCustomer(idx(drop));
          if (!c) break;
          const count = c.issues.length;
          const result = k.serveFromSlot(day, g.from!, c);
          const issue = c.issues[count];
          if (result) {
            sound = 'coin';
            coinPitch = streak.serve(result.grade);
            const left = c.items.filter(it => !it.done).length;
            const text = serveText(result.perfect ? 'Perfect!' : issue ? feedback[issue] : result.grade, result.pay, left);
            // Mid-order there is no payout pill: start the plain text where the pill would, clear of the customers' faces.
            float(e.clientX, left ? innerHeight * .66 : e.clientY + 26, text, result.mult < 0.9);
          }
          renderCounter();
        }
      }
      break;
    }
  }
  const { clientX: x, clientY: y } = e;
  const refused = !sound && Math.hypot(x - g.origin[0], y - g.origin[1]) >= 8 &&
    (g.kind !== 'plate' || !hit([`plate${g.from}`], x, y));
  endDrag(g, sound ? (bin ? undefined : drop) : null, refused);
  if (sound) sfx(sound, sound === 'coin' ? { pitch: coinPitch } : undefined);
  if (sound === 'coin') buzz('serve');
  if (refused) {
    sfx('refuse');
    buzz('refuse');
    float(x, Math.max(36, y - 58), dropReason(g.kind, x, y), true);
  }
  renderHud();
}

/** A tap on the bin or carton sends one item to the first free toaster slot or pan, with the same model calls as a drop. */
function tapSend(g: Extract<Gesture, { type: 'drag' }>, day: NonNullable<typeof ui.day>, e: PointerEvent): void {
  const bread = g.kind === 'bread';
  const list = bread ? day.toasters : day.pans;
  const i = list.findIndex((_, n) => bread ? k.breadToToaster(day, n) : k.eggToPan(day, n));
  if (i < 0) {
    endDrag(g, undefined);
    float(e.clientX, e.clientY - 30, bread ? 'Toaster is busy' : 'Pans are full', true);
    return;
  }
  endDrag(g, (bread ? 'toaster' : 'pan') + i);
  sfx(bread ? 'plop' : 'crack');
}

export function bindInput(): void {
  $('stage').addEventListener('touchmove', e => {
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  // Only the starting finger can move or commit the gesture. Capture mouse drags too.
  function cancel(): void {
    owner = null;
    onCancel();
  }
  addEventListener('pointerdown', e => {
    if (owner !== null || !e.isPrimary || e.button !== 0) return;
    onDown(e);
    if (!G) return;
    owner = e.pointerId;
    const node = e.target;
    if (node instanceof Element && node.hasPointerCapture(e.pointerId) === false && e.isTrusted) {
      node.setPointerCapture(e.pointerId);
    }
  });
  addEventListener('pointermove', e => {
    if (owner !== e.pointerId) return;
    if (G?.type === 'rub') {
      for (const point of e.getCoalescedEvents?.() ?? []) onMove(point);
    }
    onMove(e);
  });
  addEventListener('pointerup', e => {
    if (owner !== e.pointerId) return;
    owner = null;
    if (popupOpen() || ui.day?.over) return onCancel();
    onUp(e);
  });
  addEventListener('pointercancel', e => {
    if (owner === e.pointerId || !e.isTrusted && !e.pointerId) cancel();
  });
  addEventListener('lostpointercapture', e => { if (owner === e.pointerId) cancel(); });
  addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  addEventListener('resize', () => {
    if (G) cancel();
  });
}
