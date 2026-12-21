// Pointer input: taps, drags and swipes become model actions. One gesture is active at a time.
// Pointers arrive in screen pixels; things are found with the stage's hit regions, which follow the camera.
import type { Container } from 'pixi.js';
import { hatchCustomer, highlightCustomer } from './hatch';
import * as k from '../game/kitchen';
import { coverage } from '../game/plate';
import type { Issue, SpreadLayer } from '../game/types';
import { openBook, openReviews, openTicket } from './screens';
import { binnable, distanceToBox, isTap, knifeStroke, knifeSwipe, leverSwipe, toUnit, type DragKind, type Pt } from './gestures';
import { $, currentDay, popupOpen, ui } from './state';
import { float, renderCounter, renderHud, renderTools } from './render';
import { dropAt, hit, names, updateCamera, where } from './stage';
import { openTrash, cutFx, drawHot, ghostFor, moveGhost, settleGhost, plateView, brushRadius } from './views';
import { Loop, sfx } from './sound';
import { eggStage } from '../game/pan';

const feedback: Record<Issue, string> = {
  burnt: 'Burnt', pale: 'Too pale', dark: 'Too dark', toasted: 'Wanted soft bread',
  spread: 'Check spread', patchy: 'Patchy spread', runny: 'Runny egg', eggburnt: 'Overdone egg',
  tops: 'Check toppings', cut: 'Wrong cut', slow: 'Long wait',
};
type Extra = { tid?: number; pan?: number; from?: number; down?: { x: number; y: number; t: number } };
type Gesture =
  | ({ type: 'drag'; kind: DragKind; ghost: Container; dim: Container | null; x: number; y: number } & Extra)
  | { type: 'lever'; i: number; y: number }
  | { type: 'rub'; costBefore: number; slot: number; layer: SpreadLayer; last: Pt | null; prior: number; cells0: number[]; stroke: [number, number][] }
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
  G = { type: 'drag', kind, ghost, dim, x: e.clientX, y: e.clientY, ...extra };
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

function endDrag(g: Extract<Gesture, { type: 'drag' }>, target: string | null | undefined): void {
  $('hint').style.visibility = '';
  settleGhost(g.ghost, target);
  openTrash(false);
  highlightCustomer();
  if (g.dim) g.dim.alpha = 1;
  drawHot(null);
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
  if (t.closest?.('[data-book]')) return void openBook();
  const detail = t.closest<HTMLElement>('[data-order-seat]');
  if (detail) return void openTicket(hatchCustomer(Number(detail.dataset.orderSeat)));
  if (t.closest?.('#ticket')) return void openTicket();
  if (t.closest?.('#stars')) return void openReviews();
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
    if (k.turnDial(day, idx(dial))) sfx('tick');
    else float(x, innerHeight * .54, 'Lift the lever first');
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
    renderTools();
    return;
  }
  const pl = hit(SLOTS, x, y);
  if (pl) {
    const slot = idx(pl);
    const plate = day.slots[slot]!;
    const T = ui.tool;
    if (T?.kind === 'knife') {
      if (!plate.cut) G = { type: 'cut', slot, x, y };
      return;
    }
    if (T && hit([`slice${slot}`], x, y)) {
      if (plate.cut) return;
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
        if (k.topping(day, slot, T.name)) sfx('plop');
        ui.tool = null;
        renderTools();
        renderHud();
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
      renderTools();
    }
    return;
  }
  if (g.type === 'lever') {
    const dir = leverSwipe(e.clientY - g.y);
    const toaster = day.toasters.find(t => t.on) ?? day.toasters.find(t => t.bread !== null) ?? day.toasters[g.i]!;
    if (dir === 'down' && k.pullLeverDown(day, g.i)) sfx('lever');
    else if (dir === 'up' && k.pushLeverUp(day, g.i)) sfx('pop');
    else float(e.clientX, innerHeight * .54, toaster.bread === null ? 'Add bread first' : toaster.on ? 'Lift to pop' : 'Pull down to toast');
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
  endDrag(g, bin ? undefined : drop);
  switch (g.kind) {
    case 'egg':
      if (drop?.startsWith('pan') && k.eggToPan(day, idx(drop))) sfx('crack');
      break;
    case 'panegg':
      if (bin) k.binPanEgg(day, g.pan!);
      else if (drop?.startsWith('slot')) k.panEggToPlate(day, g.pan!, idx(drop));
      break;
    case 'bread':
      if (bin) k.binBread(day);
      else if ((drop?.startsWith('slot') && k.breadToPlate(day, idx(drop))) || (drop?.startsWith('toaster') && k.breadToToaster(day, idx(drop)))) sfx('plop');
      break;
    case 'toast':
      if (bin) k.binToast(day, g.tid!);
      else if (drop?.startsWith('slot')) k.toastToPlate(day, g.tid!, idx(drop));
      break;
    case 'plate': {
      if (bin) k.binPlate(day, g.from!);
      else {
        const to = drop?.startsWith('slot') ? idx(drop) : -1;
        if (to >= 0 && to !== g.from) k.movePlate(day, g.from!, to);
        else if (drop?.startsWith('cust')) {
          const c = hatchCustomer(idx(drop));
          if (!c) break;
          const count = c.issues.length;
          const result = k.serveFromSlot(day, g.from!, c);
          const issue = c.issues[count];
          if (result) {
            sfx('coin');
            float(e.clientX, e.clientY + 26, (result.perfect ? 'Perfect!' : issue ? feedback[issue] : result.grade) + ' +$' + result.pay.toFixed(2), result.mult < 0.9);
          }
          renderCounter();
        }
      }
      break;
    }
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
    updateCamera();
  });
}
