// Pointer input: taps, drags and swipes become model actions. One gesture is active at a time.
import { TRAY_MAX } from '../game/content';
import * as k from '../game/kitchen';
import { brushOf } from '../game/shop';
import type { SpreadLayer } from '../game/types';
import { openBook, openReviews, openTicket } from './screens';
import { accepts, inBin, isSendUp, knifeSwipe, leverSwipe, toUnit, type DragKind, type Pt } from './gestures';
import { $, currentDay, popupOpen, ui, vh } from './state';
import { float, go, renderCounter, renderHud, renderPans, renderSlots, renderToasters, renderTools, drawSpread, setScroll } from './render';
import { beep } from './sound';
import { breadHTML } from './render';
import { eggSprite } from './sprites';

type Gesture =
  | { type: 'drag'; kind: DragKind; ghost: HTMLElement; src: HTMLElement; y0: number; x: number; y: number; tid?: number; pan?: number; from?: number; li?: number }
  | { type: 'lever'; i: number; y: number }
  | { type: 'rub'; slot: number; layer: SpreadLayer; last: Pt; y0: number; cells0: number[]; stroke: [number, number][] }
  | { type: 'cut'; slot: number; x: number; y: number }
  | { type: 'pan'; x: number; scroll0: number }
  | { type: 'none' };

let G: Gesture | null = null;

export const dragging = (): boolean => G?.type === 'drag';
export const dragX = (): number => (G?.type === 'drag' ? G.x : -1);

const under = (e: PointerEvent, sel: string): HTMLElement | undefined =>
  document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest<HTMLElement>(sel)).find(Boolean) ?? undefined;

const zone = (e: PointerEvent, kind: DragKind): HTMLElement | undefined =>
  document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest<HTMLElement>('[data-drop]')).find((x) => x && accepts(x.dataset.drop ?? '', kind)) ?? undefined;

function startDrag(e: PointerEvent, src: HTMLElement, kind: DragKind, extra: { tid?: number; pan?: number; from?: number; li?: number } = {}, made?: HTMLElement): void {
  const ghost = made ?? (src.cloneNode(true) as HTMLElement);
  ghost.removeAttribute('id');
  ghost.classList.add('drag');
  if (!made) {
    ghost.style.width = src.offsetWidth + 'px';
    ghost.style.height = src.offsetHeight + 'px';
  }
  src.querySelectorAll('canvas').forEach((c, i) => {
    const d = ghost.querySelectorAll('canvas')[i];
    if (!d) return;
    d.width = c.width;
    d.height = c.height;
    d.getContext('2d')?.drawImage(c, 0, 0);
  });
  document.body.appendChild(ghost);
  G = { type: 'drag', kind, ghost, src, y0: e.clientY, x: e.clientX, y: e.clientY, ...extra };
  if (kind !== 'bread' && kind !== 'egg') src.style.opacity = '.25';
  $('binzone').style.display = kind === 'bread' || kind === 'egg' || kind === 'landed' ? 'none' : 'grid';
  moveDrag(e);
}

function ghostOf(html: string, w: string, h: string): HTMLElement {
  const el = document.createElement('div');
  el.innerHTML = html;
  const ghost = el.firstElementChild?.tagName === 'DIV' ? (el.firstElementChild as HTMLElement) : el;
  ghost.style.width = w;
  ghost.style.height = h;
  return ghost;
}

function moveDrag(e: PointerEvent): void {
  if (G?.type !== 'drag') return;
  G.x = e.clientX;
  G.y = e.clientY;
  G.ghost.style.left = e.clientX + 'px';
  G.ghost.style.top = e.clientY + 'px';
  document.querySelectorAll('.hot').forEach((x) => x.classList.remove('hot'));
  (G.kind === 'landed' ? under(e, '#cust') : zone(e, G.kind))?.classList.add('hot');
}

const slotToastBox = (slot: number): DOMRect | null => document.querySelector(`[data-slot="${slot}"] .bread`)?.getBoundingClientRect() ?? null;
const unit = (e: PointerEvent, slot: number): [number, number] => {
  const r = slotToastBox(slot);
  return r ? toUnit([e.clientX, e.clientY], r) : [0, 0];
};

function sendUp(slot: number, e: PointerEvent): void {
  const day = currentDay();
  if (day.tray.length >= TRAY_MAX) {
    float(e.clientX, e.clientY, 'The counter is full: serve a plate first', true);
    day.events.length = 0;
    renderSlots();
    return;
  }
  k.sendUp(day, slot);
  renderSlots();
  renderCounter();
  setTimeout(() => go(0), 150);
}

function onDown(e: PointerEvent): void {
  if (!ui.day || popupOpen()) return;
  const day = ui.day;
  const t = e.target as HTMLElement;
  if (t.closest('[data-book]')) return void openBook();
  if (t.closest('#ticket')) return void openTicket();
  if (t.closest('#stars')) return void openReviews();
  const gb = t.closest<HTMLElement>('[data-go]');
  if (gb) return go(Number(gb.dataset.go) as 0 | 1);
  const rp = t.closest<HTMLElement>('[data-reply]');
  if (rp) {
    k.reply(day, rp.dataset.reply === 'huh' ? 'huh' : 'ok');
    if (rp.dataset.reply !== 'huh') {
      const c = day.customer;
      setTimeout(() => ui.day === day && day.customer === c && ui.view === 0 && !day.tray.length && go(1), 500);
    }
    renderCounter();
    renderHud();
    return;
  }
  if (ui.view === 0) {
    const lp = t.closest<HTMLElement>('[data-src="landed"]');
    if (lp) startDrag(e, lp, 'landed', { li: Number(lp.dataset.li) });
    return;
  }
  const dl = t.closest<HTMLElement>('[data-dial]');
  if (dl) {
    if (k.turnDial(day, Number(dl.dataset.dial))) renderToasters();
    return;
  }
  const lv = t.closest<HTMLElement>('[data-lever]');
  if (lv) {
    G = { type: 'lever', i: Number(lv.dataset.lever), y: e.clientY };
    return;
  }
  const tool = t.closest<HTMLElement>('[data-tool]');
  if (tool) {
    const kind = tool.dataset.tool as 'spread' | 'top' | 'knife';
    const name = tool.dataset.name as string;
    const same = ui.tool && (ui.tool.kind === 'knife' ? 'knife' : ui.tool.name) === name;
    ui.tool = same ? null : kind === 'knife' ? { kind } : ({ kind, name } as typeof ui.tool);
    renderTools();
    return;
  }
  const pl = t.closest<HTMLElement>('[data-pid]');
  if (pl) {
    const slot = Number(pl.dataset.pid);
    const plate = day.slots[slot];
    const T = ui.tool;
    if (plate && T && !plate.cut && t.closest('.toast')) {
      if (T.kind === 'spread') {
        const layer = k.beginSpread(day, slot, T.name);
        if (layer) {
          const pt = unit(e, slot);
          const stroke: [number, number][] = [pt];
          const strokes = ui.strokes.get(layer) ?? [];
          strokes.push(stroke);
          ui.strokes.set(layer, strokes);
          G = { type: 'rub', slot, layer, last: pt, y0: e.clientY, cells0: layer.cells.slice(), stroke };
          k.rub(layer, pt, pt, brushOf(ui.progress));
          drawSpread(pl.querySelector('canvas'), plate);
          renderHud();
        }
        return;
      }
      if (T.kind === 'top') {
        k.topping(day, slot, T.name);
        ui.tool = null;
        renderSlots();
        renderTools();
        renderHud();
        return;
      }
      G = { type: 'cut', slot, x: e.clientX, y: e.clientY };
      return;
    }
    if (T) {
      ui.tool = null;
      renderTools();
    }
    startDrag(e, pl, 'plate', { from: slot });
    return;
  }
  const ts = t.closest<HTMLElement>('.toaster');
  if (ts) {
    const i = Number(ts.dataset.tid);
    const tt = day.toasters[i];
    const tb = document.getElementById('tb' + i);
    if (tt && tt.bread !== null && !tt.on && tb) return void startDrag(e, tb, 'toast', { tid: i });
  }
  const src = t.closest<HTMLElement>('[data-src]');
  if (src) {
    const kind = src.dataset.src;
    if (kind === 'bread') startDrag(e, src, 'bread', {}, ghostOf(breadHTML(0), '16vh', '16vh'));
    else if (kind === 'egg') startDrag(e, src, 'egg', {}, ghostOf(`<img alt="" src="${eggSprite('runny')}" style="width:100%;height:100%">`, '9vh', '9vh'));
    else if (kind === 'panegg') startDrag(e, src, 'panegg', { pan: Number(src.dataset.pan) });
    else startDrag(e, src, 'toast', { tid: Number(src.dataset.tid) });
    return;
  }
  G = { type: 'pan', x: e.clientX, scroll0: ui.scroll };
}

function onMove(e: PointerEvent): void {
  if (!G || !ui.day) return;
  if (G.type === 'drag') moveDrag(e);
  else if (G.type === 'pan') setScroll(G.scroll0 - (e.clientX - G.x));
  else if (G.type === 'rub') {
    const plate = ui.day.slots[G.slot];
    if (!plate) return;
    const pt = unit(e, G.slot);
    if (Math.hypot(pt[0] - G.last[0], pt[1] - G.last[1]) < 0.03) return;
    const cov = k.rub(G.layer, G.last, pt, brushOf(ui.progress));
    G.stroke.push(pt as [number, number]);
    G.last = pt;
    drawSpread(document.querySelector<HTMLCanvasElement>(`[data-cv="${G.slot}"]`), plate);
    if (cov >= 100) {
      ui.tool = null;
      renderTools();
      G = { type: 'none' };
    }
  }
}

function onUp(e: PointerEvent): void {
  if (!G || !ui.day) return;
  const g = G;
  G = null;
  const day = ui.day;
  $('binzone').style.display = 'none';
  document.querySelectorAll('.hot').forEach((x) => x.classList.remove('hot'));
  if (g.type === 'pan') {
    if (Math.abs(e.clientX - g.x) < 8 && ui.tool) {
      ui.tool = null;
      renderTools();
    }
    return;
  }
  if (g.type === 'lever') {
    const dir = leverSwipe(e.clientY - g.y);
    if (dir === 'down') k.pullLeverDown(day, g.i);
    else if (dir === 'up' && k.pushLeverUp(day, g.i)) beep();
    renderToasters();
    return;
  }
  if (g.type === 'rub') {
    const top = document.querySelector(`[data-slot="${g.slot}"]`)?.getBoundingClientRect().top ?? 0;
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
      ui.tool = null;
      renderSlots();
      renderTools();
    }
    return;
  }
  if (g.type !== 'drag') return;
  g.ghost.remove();
  g.src.style.opacity = '';
  const bin = inBin(e.clientY, innerHeight, g.kind);
  const slotOf = (z?: HTMLElement): number => (z ? Number(z.dataset.slot) : -1);
  switch (g.kind) {
    case 'egg': {
      const z = zone(e, 'egg');
      if (z && k.eggToPan(day, Number(z.dataset.pan))) {
        renderPans();
        renderHud();
      }
      break;
    }
    case 'panegg': {
      if (bin) k.binPanEgg(day, g.pan!);
      else if (!k.panEggToPlate(day, g.pan!, slotOf(zone(e, 'panegg')))) break;
      renderPans();
      renderSlots();
      break;
    }
    case 'bread': {
      const z = zone(e, 'bread');
      if (!z) break;
      if (z.dataset.slot !== undefined) k.breadToPlate(day, Number(z.dataset.slot));
      else k.breadToToaster(day, Number(z.dataset.tid));
      renderToasters();
      renderSlots();
      renderHud();
      break;
    }
    case 'toast': {
      if (bin) k.binToast(day, g.tid!);
      else if (!k.toastToPlate(day, g.tid!, slotOf(zone(e, 'toast')))) break;
      renderToasters();
      renderSlots();
      break;
    }
    case 'plate': {
      if (bin) {
        k.binPlate(day, g.from!);
        renderSlots();
      } else {
        const to = slotOf(zone(e, 'plate'));
        if (to >= 0 && to !== g.from) {
          if (k.movePlate(day, g.from!, to)) renderSlots();
        } else if (isSendUp(g.y0, e.clientY, innerHeight)) sendUp(g.from!, e);
      }
      break;
    }
    case 'landed': {
      if (!under(e, '#cust') || !day.customer || day.customer.state !== 'waiting') break;
      const r = k.serve(day, g.li!);
      if (r) float(e.clientX, e.clientY - 40, `${r.perfect ? 'Perfect!' : r.grade} +$${r.pay.toFixed(2)}`, r.mult < 0.9);
      renderCounter();
      renderHud();
      break;
    }
  }
  renderHud();
}

/** While dragging in the kitchen, the counter scrolls when the finger nears the screen edge. */
export function edgeScroll(dt: number): void {
  if (G?.type !== 'drag' || ui.view !== 1) return;
  const ed = innerWidth * 0.07;
  if (G.x < ed) setScroll(ui.scroll - innerWidth * 0.9 * dt);
  else if (G.x > innerWidth - ed) setScroll(ui.scroll + innerWidth * 0.9 * dt);
}

export function bindInput(): void {
  addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('resize', () => {
    if (!ui.day) return;
    setScroll(ui.scroll);
    renderSlots();
    renderCounter();
  });
}
