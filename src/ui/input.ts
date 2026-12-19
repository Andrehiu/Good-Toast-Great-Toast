// Pointer input: taps, drags and swipes become model actions. One gesture is active at a time.
// Pointers arrive in screen pixels; things are found with the stage's hit regions, which follow the camera.
import type { Container } from 'pixi.js';
import { TRAY_MAX } from '../game/content';
import * as k from '../game/kitchen';
import { brushOf } from '../game/shop';
import type { SpreadLayer } from '../game/types';
import { openBook, openReviews, openTicket } from './screens';
import { binnable, isSendUp, knifeSwipe, leverSwipe, toUnit, type DragKind, type Pt } from './gestures';
import { $, currentDay, popupOpen, ui, vh } from './state';
import { float, go, renderCounter, renderHud, renderTools } from './render';
import { dropAt, hit, maxScroll, names, scale, setScroll, where } from './stage';
import { cutFx, drawHot, flyUp, ghostFor, moveGhost, plateView, type GhostKind } from './views';
import { Loop, sfx } from './sound';
import { eggStage } from '../game/pan';

type Extra = { tid?: number; pan?: number; from?: number; li?: number };
type Gesture =
  | ({ type: 'drag'; kind: DragKind; ghost: Container; dim: Container | null; y0: number; x: number; y: number } & Extra)
  | { type: 'lever'; i: number; y: number }
  | { type: 'rub'; costBefore: number; slot: number; layer: SpreadLayer; last: Pt; y0: number; cells0: number[]; stroke: [number, number][] }
  | { type: 'cut'; slot: number; x: number; y: number }
  | { type: 'pan'; x: number; scroll0: number };

let G: Gesture | null = null;
const scrape = new Loop('scrape', 0.35);

export const dragging = (): boolean => G?.type === 'drag';
export const dragX = (): number => (G?.type === 'drag' ? G.x : -1);

const idx = (name: string | null): number => (name ? Number(name.replace(/\D/g, '')) : -1);
const SLOTS = ['plate0', 'plate1', 'plate2', 'plate3', 'plate4', 'plate5'];

function startDrag(e: PointerEvent, kind: DragKind, ghost: Container, dim: Container | null, extra: Extra = {}): void {
  G = { type: 'drag', kind, ghost, dim, y0: e.clientY, x: e.clientX, y: e.clientY, ...extra };
  if (dim) dim.alpha = 0.25;
  if (binnable(kind)) {
    $('binzone').style.display = 'grid';
    $('hint').style.visibility = 'hidden';
  }
  moveDrag(e);
}

function moveDrag(e: PointerEvent): void {
  if (G?.type !== 'drag') return;
  G.x = e.clientX;
  G.y = e.clientY;
  moveGhost(G.ghost, e.clientX, e.clientY);
  const target = G.kind === 'landed' ? 'cust' : dropAt(G.kind, e.clientX, e.clientY);
  drawHot(target ? where(target) : null);
}

function endDrag(g: Extract<Gesture, { type: 'drag' }>): void {
  $('hint').style.visibility = '';
  g.ghost.destroy({ children: true });
  if (g.dim) g.dim.alpha = 1;
  drawHot(null);
}

/** The pointer in the 0..1 square of the toast on a slot. */
const unit = (e: PointerEvent, slot: number): [number, number] => {
  const r = where(`slice${slot}`);
  return r ? toUnit([e.clientX, e.clientY], { left: r.x, top: r.y, width: r.width, height: r.height }) : [0, 0];
};

function sendUp(slot: number, e: PointerEvent): void {
  const day = currentDay();
  const plate = day.slots[slot];
  if (day.tray.length >= TRAY_MAX) {
    float(e.clientX, e.clientY, 'The counter is full: serve a plate first', true);
    day.events.length = 0;
    return;
  }
  if (k.sendUp(day, slot) && plate) {
    flyUp(plate, slot);
    sfx('clink');
  }
  renderCounter();
  setTimeout(() => go(0), 150);
}

function onDown(e: PointerEvent): void {
  if (!ui.day || popupOpen()) return;
  const day = ui.day;
  const t = e.target as HTMLElement;
  if (t.closest?.('#mute')) return;
  if (t.closest?.('[data-book]')) return void openBook();
  if (t.closest?.('#ticket')) return void openTicket();
  if (t.closest?.('#stars')) return void openReviews();
  const gb = t.closest?.<HTMLElement>('[data-go]');
  if (gb) return go(Number(gb.dataset.go) as 0 | 1);
  const rp = t.closest?.<HTMLElement>('[data-reply]');
  if (rp) {
    sfx('button');
    k.reply(day, rp.dataset.reply === 'huh' ? 'huh' : 'ok');
    if (rp.dataset.reply !== 'huh') {
      const c = day.customer;
      setTimeout(() => ui.day === day && day.customer === c && ui.view === 0 && !day.tray.length && go(1), 500);
    }
    renderCounter();
    renderHud();
    return;
  }
  const { clientX: x, clientY: y } = e;
  if (ui.view === 0) {
    const lp = hit(['landed0', 'landed1', 'landed2'], x, y);
    if (lp) {
      const li = idx(lp);
      startDrag(e, 'landed', ghostFor('landed', day.tray[li]), null, { li });
    }
    return;
  }
  const dial = hit(names('dial'), x, y);
  if (dial) return void (k.turnDial(day, idx(dial)) && sfx('tick'));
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
    if (T && !plate.cut && (T.kind === 'knife' || hit([`slice${slot}`], x, y))) {
      if (T.kind === 'spread') {
        const costBefore = day.ledger.ingredients;
        const layer = k.beginSpread(day, slot, T.name);
        if (layer) {
          const pt = unit(e, slot);
          const stroke: [number, number][] = [pt];
          ui.strokes.set(layer, [...(ui.strokes.get(layer) ?? []), stroke]);
          G = { type: 'rub', costBefore, slot, layer, last: pt, y0: y, cells0: layer.cells.slice(), stroke };
          k.rub(layer, pt, pt, brushOf(ui.progress));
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
      G = { type: 'cut', slot, x, y };
      return;
    }
    if (T) {
      ui.tool = null;
      renderTools();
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
  if (hit(['bin'], x, y)) return startDrag(e, 'bread', ghostFor('bread'), null);
  if (hit(['carton'], x, y)) return startDrag(e, 'egg', ghostFor('egg'), null);
  const pe = hit(['panegg0', 'panegg1'], x, y);
  if (pe) {
    const pan = idx(pe);
    const stage = eggStage(day.pans[pan]!.egg ?? 0);
    return startDrag(e, 'panegg', ghostFor('panegg', undefined, 0, `egg-${stage === 'runny' ? 'frying' : stage}`), null, { pan });
  }
  G = { type: 'pan', x, scroll0: ui.scroll };
}

function onMove(e: PointerEvent): void {
  if (!G || !ui.day) return;
  if (G.type === 'drag') moveDrag(e);
  else if (G.type === 'pan') setScroll(G.scroll0 - (e.clientX - G.x) / scale());
  else if (G.type === 'rub' && ui.tool) {
    const plate = ui.day.slots[G.slot];
    if (!plate) return;
    const pt = unit(e, G.slot);
    if (Math.hypot(pt[0] - G.last[0], pt[1] - G.last[1]) < 0.03) return;
    const cov = k.rub(G.layer, G.last, pt, brushOf(ui.progress));
    plateView(plate)?.rub(G.last, pt);
    G.stroke.push(pt as [number, number]);
    G.last = pt;
    if (cov >= 100) {
      ui.tool = null;
      renderTools();
      scrape.set(false);
      // Keep the stroke until release so pointercancel can roll it back.
    }
  }
}

function onCancel(): void {
  const g = G;
  G = null;
  $('binzone').style.display = 'none';
  scrape.set(false);
  if (g?.type === 'drag') endDrag(g);
  if (g?.type === 'rub' && ui.day) {
    const plate = ui.day.slots[g.slot];
    if (!plate?.spreads.includes(g.layer)) return;
    g.layer.cells = g.cells0;
    ui.strokes.set(g.layer, (ui.strokes.get(g.layer) ?? []).filter(s => s !== g.stroke));
    k.abandonSpread(ui.day, g.slot, g.layer);
    ui.day.ledger.ingredients = g.costBefore;
    plateView(plate)?.sync(true);
    renderHud();
  }
}

function onUp(e: PointerEvent): void {
  if (!G || !ui.day) return;
  const g = G;
  G = null;
  const day = ui.day;
  const binTop = g.type === 'drag' ? $('binzone').getBoundingClientRect().top : 0;
  $('binzone').style.display = 'none';
  scrape.set(false);
  if (g.type === 'pan') {
    if (Math.abs(e.clientX - g.x) < 8 && ui.tool) {
      ui.tool = null;
      renderTools();
    }
    return;
  }
  if (g.type === 'lever') {
    const dir = leverSwipe(e.clientY - g.y);
    if (dir === 'down') k.pullLeverDown(day, g.i) && sfx('lever');
    else if (dir === 'up' && k.pushLeverUp(day, g.i)) sfx('pop');
    return;
  }
  if (g.type === 'rub' && ui.tool) {
    const top = where(`slice${g.slot}`)?.y ?? 0;
    if (e.clientY < top - 4 * vh() && g.y0 - e.clientY > innerHeight * 0.22) {
      g.layer.cells = g.cells0;
      ui.strokes.set(g.layer, (ui.strokes.get(g.layer) ?? []).filter((s) => s !== g.stroke));
      k.abandonSpread(day, g.slot, g.layer);
      ui.tool = null;
      renderTools();
      sendUp(g.slot, e);
    }
    return;
  }
  if (g.type === 'cut') {
    const r = knifeSwipe(e.clientX - g.x, e.clientY - g.y, vh());
    if (r === 'short') return void float(e.clientX, e.clientY - 30, 'Swipe all the way across', true);
    if (k.cut(day, g.slot, e.clientX - g.x, e.clientY - g.y)) {
      sfx('crunch');
      cutFx(g.x, g.y, e.clientX, e.clientY);
      ui.tool = null;
      renderTools();
    }
    return;
  }
  if (g.type !== 'drag') return;
  endDrag(g);
  const bin = binnable(g.kind) && e.clientY >= binTop;
  const drop = dropAt(g.kind, e.clientX, e.clientY);
  switch (g.kind) {
    case 'egg':
      if (drop?.startsWith('pan') && k.eggToPan(day, idx(drop))) sfx('crack');
      break;
    case 'panegg':
      if (bin) k.binPanEgg(day, g.pan!);
      else if (drop?.startsWith('slot')) k.panEggToPlate(day, g.pan!, idx(drop));
      break;
    case 'bread':
      if ((drop?.startsWith('slot') && k.breadToPlate(day, idx(drop))) || (drop?.startsWith('toaster') && k.breadToToaster(day, idx(drop)))) sfx('plop');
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
        else if (isSendUp(g.y0, e.clientY, innerHeight)) sendUp(g.from!, e);
      }
      break;
    }
    case 'landed': {
      const over = where('cust');
      const inCust = !!over && e.clientX >= over.x && e.clientX <= over.x + over.width && e.clientY >= over.y && e.clientY <= over.y + over.height;
      if (!inCust || !day.customer || day.customer.state !== 'waiting') break;
      const r = k.serve(day, g.li!);
      if (r) sfx('coin');
      if (r) float(e.clientX, e.clientY - 40, `${r.perfect ? 'Perfect!' : r.grade} +$${r.pay.toFixed(2)}`, r.mult < 0.9);
      renderCounter();
      break;
    }
  }
  renderHud();
}

/** While dragging in the kitchen, the counter scrolls when the finger nears the screen edge. */
export function edgeScroll(dt: number): void {
  if (G?.type !== 'drag' || ui.view !== 1) return;
  const ed = innerWidth * 0.07;
  const step = (innerWidth * 0.9 * dt) / scale();
  if (G.x < ed) setScroll(ui.scroll - step);
  else if (G.x > innerWidth - ed) setScroll(Math.min(maxScroll(), ui.scroll + step));
}

export function bindInput(): void {
  addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onCancel);
  addEventListener('resize', () => ui.day && setScroll(ui.scroll));
}
