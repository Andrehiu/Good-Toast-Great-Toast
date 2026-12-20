// The things in the play area, drawn with Pixi. Each frame `syncWorld` makes them match the Day.
import { Container, Graphics, Point, Rectangle, Sprite, Text, TilingSprite } from 'pixi.js';
import type { SpriteName } from '../art';
import { DishView } from '../art/pixi/dish';
import { DUR, EASE, PanEgg, Particles, ToasterView, lerp, reducedMotion, sendUp, swipe, tween } from '../art/pixi/fx';
import { LEVELS, recipe } from '../game/content';
import { moodOf, patience } from '../game/day';
import { eggStage } from '../game/pan';
import { SPECIAL_BONUS, menuFor } from '../game/ramp';
import { brushOf, stocked } from '../game/shop';
import type { Day, Plate, Spread } from '../game/types';
import { H, KW, app, art, caption, clearRegions, counterRoom, dragLayer, kitchenRoom, region, roomW, scale, where, world } from './stage';
import { ui } from './state';

type Pt = readonly [number, number];
const sprite = (name: SpriteName, x: number, y: number, w: number, parent: Container): Sprite => {
  const s = new Sprite(art.tex(name));
  s.height = (w * s.texture.height) / s.texture.width;
  s.width = w;
  s.position.set(x, y);
  return parent.addChild(s);
};

// ---- one plate with its toast ----
export const PLATE_W = 215;
export const PLATE_H = (PLATE_W * 104) / 150;
const TOAST = 105;
const TX = PLATE_W / 2 - TOAST / 2;
const TY = (PLATE_H * 48) / 104 - TOAST / 2;
/** The toast's slice, in plate-local units. */
export const SLICE = { x: TX, y: TY, w: TOAST, h: TOAST };

// Keep scoring and rendered strokes the same size (~34 px diameter on a phone).
export const brushRadius = (): number => brushOf(ui.progress) * 1.5;

let seeds = 0;
const eggLook = (p: Plate): 'ready' | 'crispy' | 'burnt' => {
  const s = eggStage(p.egg ?? 0);
  return s === 'runny' ? 'ready' : s;
};

/** A plate and the toast on it, drawn from the model. Rebuilds the dish when something is added, and browns it as the model changes. */
export class PlateView extends Container {
  private dish: DishView | null = null;
  private holder = new Container();
  private sig = '';
  private readonly seed = seeds++;
  constructor(readonly plate: Plate) {
    super();
    sprite('plate', 0, 0, PLATE_W, this);
    this.holder.position.set(TX, TY);
    this.holder.scale.set(TOAST / 100);
    this.addChild(this.holder);
    this.sync();
  }

  sync(force = false): void {
    const p = this.plate;
    const layer = p.spreads[p.spreads.length - 1];
    const sig = [layer?.kind ?? '', p.tops.join('+'), p.tops.includes('egg') ? eggLook(p) : '', p.cut ?? ''].join('|');
    if (force || sig !== this.sig) {
      const first = this.sig === '';
      const prev = this.sig.split('|');
      this.sig = sig;
      this.dish?.destroy();
      const dish = new DishView(art, {
        doneness: p.doneness / 100,
        toppings: p.tops.map((t) => (t === 'egg' ? { kind: 'egg' as const, state: eggLook(p) } : { kind: 'cheese' as const })),
        seed: this.seed,
        ...(layer ? { spread: layer.kind } : {}),

      });
      this.dish = this.holder.addChild(dish);
      if (layer) for (const s of ui.strokes.get(layer) ?? []) for (let i = 0; i < s.length; i++) this.rub(s[Math.max(0, i - 1)]!, s[i]!);
      if (p.cut) {
        // Bake the cut once after painting, never twice per historical brush dab.
        dish.setCut(p.cut);
        dish.open = 1;
        if (!first && !prev[3]) {
          dish.open = 0;
          void tween(DUR.slow, (k) => !dish.destroyed && (dish.open = k), EASE.spring);
        }
      }
      if (!first && p.tops.includes('cheese') && !prev[1]!.includes('cheese')) {
        dish.melt = 0;
        void tween(DUR.cook, (k) => !dish.destroyed && (dish.melt = k), EASE.out);
      }
    }
    if (this.dish && this.dish.doneness !== p.doneness / 100) this.dish.doneness = p.doneness / 100;
  }

  /** Paint a rub from a to b (unit square coordinates of the slice) into the spread. */
  rub(a: Pt, b: Pt): void {
    const r = brushRadius() * 100;
    const n = Math.max(1, Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) * 100) / (r * 0.4)));
    for (let i = 1; i <= n; i++) this.dish?.paintSpread(lerp(a[0], b[0], i / n) * 100, lerp(a[1], b[1], i / n) * 100, r);
  }

  override destroy(): void {
    super.destroy({ children: true });
  }
}

// ---- state of the scene ----
const plateViews = new Map<Plate, PlateView>();
export const plateView = (p: Plate): PlateView | undefined => plateViews.get(p);

function viewFor(p: Plate, room: Container): PlateView {
  let v = plateViews.get(p);
  if (!v) plateViews.set(p, (v = new PlateView(p)));
  if (v.parent !== room) room.addChild(v);
  v.sync();
  return v;
}

// ---- layout, in world units ----
const SLOT_X = [12, 247, 482];
const SLOT_Y = 254;
const TOASTER_X = 150;
const TOASTER_Y = 62;
const PAN_X = [460, 557];
const TUBS = { butter: [680, 36, 80], jam: [778, 36, 80], avocado: [680, 151, 80], cheese: [778, 151, 80] } as const;
const KNIFE = [706, 270, 80] as const;
const DIAL = { x: 54, y: 77 };
const DIAL_TURN = { 1: -1.05, 2: 0, 3: 1.05 } as const;
const TRAY = { w: 250, h: 122 };
const TRAY_SCALE = 0.33;

// A growing line and a check mark carry the same information as the lamp colour.
function heatGauge(tv: ToasterView) {
  const gauge = tv.addChild(new Container());
  gauge.position.set(81, 55);
  gauge.addChild(new Graphics().roundRect(0, 0, 52, 25, 7).fill(0x57392e));
  const lamp = gauge.addChild(new Graphics().circle(26, 9, 6).fill(0xffffff));
  const check = gauge.addChild(new Graphics().moveTo(23, 9).lineTo(25, 11).lineTo(29, 7)
    .stroke({ color: 0x164c39, width: 2, cap: 'round' }));
  gauge.addChild(new Graphics().rect(5, 17, 42, 4).fill(0x997363));
  const bar = gauge.addChild(new Graphics().rect(5, 17, 42, 4).fill(0xfff2c7));
  bar.pivot.x = bar.x = 5;
  return { lamp, bar, check };
}

interface ToasterState { gauge: ReturnType<typeof heatGauge>; tv: ToasterView; slices: (DishView | null)[]; on: boolean; dial: number; words: ReturnType<typeof caption>[] }
const toasters: ToasterState[] = [];
interface PanState { egg: PanEgg | null; stage: string; cap: ReturnType<typeof caption>; pan: Sprite }
const pans: PanState[] = [];
let ring: Graphics;
const tools = new Map<string, Sprite>();
let crumbs: Particles;
let fxLayer: Container;
let cust: { box: Container; img: Sprite; key: string; present: number; home: number };
const BOARD = { w: 150, h: 92 };
let counterLayout = { w: 0, bg: new Sprite(), bar: new Sprite(), tray: new Graphics(), hint: caption(counterRoom, '', 0, 0), board: new Container(), special: new Text() };
let day: Day | null = null;

/** How far to move toward a target this frame; reduced motion goes all the way. */
const ease = (dt: number, rate: number): number => (reducedMotion() ? 1 : 1 - Math.exp(-dt * rate));

const dayRef = (): Day => day!;

/** Build the counter room once. Its things follow the width of the screen, so `layoutCounter` places them. */
export function buildCounter(): void {
  clearRegions('counter');
  counterRoom.removeChildren().forEach((c) => c.destroy({ children: true }));
  plateViews.clear();
  const bg = counterRoom.addChild(new Sprite(art.tex('scene-counter')));
  const box = counterRoom.addChild(new Container());
  const img = box.addChild(new Sprite(art.tex('customer-bunny-happy')));
  img.width = img.height = 289;
  region(box, 'cust', 0, 0, 289, 289, { on: () => !!day?.customer, room: 'counter' });
  const bar = counterRoom.addChild(new Sprite(art.tex('scene-counter-bar')));
  const tray = counterRoom.addChild(new Graphics());
  const hint = caption(counterRoom, 'Serving tray', 0, 0, 12);
  const board = counterRoom.addChild(new Container());
  board.addChild(new Graphics().roundRect(0, 0, BOARD.w, BOARD.h, 10).fill(0x3f5a4e).stroke({ width: 5, color: 0xb98a5c }));
  const chalk = { fontFamily: 'Fredoka, system-ui, sans-serif', fontWeight: '700' as const, fill: 0xfffaf2, align: 'center' as const, wordWrap: true, wordWrapWidth: BOARD.w - 20 };
  const title = board.addChild(new Text({ text: "Today's special", style: { ...chalk, fontSize: 16, fill: 0xffe27a } }));
  title.anchor.set(0.5, 0);
  title.position.set(BOARD.w / 2, 8);
  const special = board.addChild(new Text({ text: '', style: { ...chalk, fontSize: 17 } }));
  special.anchor.set(0.5, 0);
  special.position.set(BOARD.w / 2, 30);
  counterLayout = { w: 0, bg, bar, tray, hint, board, special };
  cust = { box, img, key: '', present: 0, home: 0 };
  for (let k = 0; k < 3; k++) region(counterRoom, `landed${k}`, 0, 0, PLATE_W * TRAY_SCALE, 64, { room: 'counter', on: () => !!day?.tray[k] });
}

function layoutCounter(): void {
  const w = roomW();
  if (counterLayout.w === w) return;
  counterLayout.w = w;
  const { bg, bar, tray, hint, board } = counterLayout;
  board.position.set(w - BOARD.w - 24, H - BOARD.h - 75);
  const cover = (s: Sprite, boxW: number, boxH: number, bottom: boolean): void => {
    const k = Math.max(boxW / s.texture.width, boxH / s.texture.height);
    s.scale.set(k);
    s.x = (boxW - s.texture.width * k) / 2;
    s.y = bottom ? H - s.texture.height * k : (boxH - s.texture.height * k) / 2;
  };
  cover(bg, w, H, false);
  cover(bar, w, H * 0.44, true);
  const tx = Math.min((w - TRAY.w) / 2, w - BOARD.w - TRAY.w - 40);
  const ty = H - TRAY.h - 60;
  tray.clear().roundRect(tx, ty, TRAY.w, TRAY.h, 14).fill({ color: 0xfff3d9, alpha: 0.72 }).stroke({ width: 2.5, color: 0x91603c, alpha: 0.65 });
  hint.position.set(tx + TRAY.w / 2, ty + TRAY.h / 2 - 8);
  cust.home = w * 0.06;
  for (let k = 0; k < 3; k++) {
    counterRoom.children.find((c) => c.label === `landed${k}`)?.position.set(tx + 8 + k * 80, ty + 12);
  }
}

const landedPos = (k: number): Point => {
  const g = counterRoom.children.find((c) => c.label === `landed${k}`);
  return new Point(g?.x ?? 0, (g?.y ?? 0) + (64 - PLATE_H * TRAY_SCALE) / 2);
};

/** Build the kitchen for a new day. Locked tubs and pans are shown dimmed. */
let trashLid: Graphics | undefined;

export function openTrash(open: boolean): void {
  if (trashLid) trashLid.rotation = open ? -0.58 : 0;
}

export function buildKitchen(d: Day): void {
  day = d;
  counterLayout.special.text = `${recipe(d.special).name}\n+${Math.round(SPECIAL_BONUS * 100)}%`;
  clearRegions('kitchen');
  plateViews.forEach((v, p) => v.parent === kitchenRoom && (v.destroy(), plateViews.delete(p)));
  kitchenRoom.removeChildren().forEach((c) => c.destroy({ children: true }));
  toasters.length = pans.length = 0;
  tools.clear();
  const wall = new TilingSprite({ texture: art.tex('kitchen-wall'), width: KW, height: H });
  wall.label = 'kitchen-wall';
  kitchenRoom.y = 35;
  wall.y = -kitchenRoom.y;
  wall.tileScale.set(H / art.tex('kitchen-wall').height);
  kitchenRoom.addChild(wall);
  ring = kitchenRoom.addChild(new Graphics());
  const rect = (name: string, x: number, y: number, w: number, h: number, opts: Parameters<typeof region>[6] = {}): void => void region(kitchenRoom, name, x, y, w, h, opts);

  function itemLabel(name: string, text: string, x: number, y: number): void {
    const label = caption(kitchenRoom, text, x, y);
    label.label = `label:${name}`;
    label.style.stroke = { color: 0xfff3d9, width: 3 };
    label.alpha = 1;
  }

  sprite('bin-bread', 10, 55, 118, kitchenRoom);
  rect('bin', 10, 55, 118, 112);
  itemLabel('bin', 'Bread', 69, 125);
  sprite('carton', 337, 70, 103, kitchenRoom);
  rect('carton', 337, 70, 103, 90);
  itemLabel('carton', 'Eggs', 388, 124);
  sprite('stove', 451, 34, 207, kitchenRoom);

  const tv = kitchenRoom.addChild(new ToasterView(art));
  tv.position.set(TOASTER_X, TOASTER_Y);
  const words = [1, 2, 3].map(l => caption(tv, LEVELS[l]!.name, 69 + (l - 2) * 42, 33, 13));
  words.forEach((word, n) => { word.label = `label:toaster0:${n}`; });
  toasters.push({ tv, gauge: heatGauge(tv), slices: [null, null], on: false, dial: 0, words });
  // One body, two drop zones and separately pickable slices. Keep the controls below them.
  for (let i = 0; i < 2; i++) {
    const x = i * 66 + 9;
    tv.addChild(new Graphics().roundRect(x, 5, 62, 8, 4).fill(0x503027));
    rect(`toaster${i}`, TOASTER_X + i * 83, TOASTER_Y - 24, 83, 149, { drop: ['bread'] });
    rect(`toast${i}`, TOASTER_X + x, TOASTER_Y - 46, 62, 60, {
      on: () => dayRef().toasters[i]!.bread !== null && !dayRef().toasters[i]!.on,
    });
  }
  rect('dial0', TOASTER_X + DIAL.x - 30, TOASTER_Y + DIAL.y - 30, 60, 60);
  rect('lever0', TOASTER_X + 106, TOASTER_Y + 17, 60, 101);
  PAN_X.forEach((x, i) => {
    const pan = sprite('pan', x, 42, 95, kitchenRoom);
    pan.label = `label:pan${i}`;
    if (!d.pans[i]) {
      pan.tint = 0x999999;
      pan.alpha = 0.5;
    }
    const cap = caption(kitchenRoom, d.pans[i] ? 'drop an egg' : 'in the shop', x + 47, 172, 10);
    pans.push({ egg: null, stage: '', cap, pan });
    rect(`pan${i}`, x, 42, 95, 95, { drop: ['egg'], on: () => !!dayRef().pans[i] });
    rect(`panegg${i}`, x + 12, 54, 70, 70, { on: () => dayRef().pans[i]?.egg != null });
  });
  const open = menuFor(ui.progress, d.plan);
  for (const [name, [x, y, w]] of Object.entries(TUBS)) {
    const ok = stocked(open, name as Spread | 'cheese');
    const s = sprite(name === 'cheese' ? 'cheese' : (`tub-${name}` as 'tub-butter'), x, y, w, kitchenRoom);
    if (!ok) {
      s.tint = 0x999999;
      s.alpha = 0.45;
    }
    tools.set(`tub:${name}`, s);
    rect(`tub:${name}`, x, y, w, w, { on: () => ok });
    itemLabel(`tub:${name}`, ok ? name : `${name}\nlocked`, x + w / 2, y + w / 2);
  }
  // Leave a gap between the knife and the pedal bin, even on narrow phones.
  rect('trash', 800, 266, 84, 104);
  const can = kitchenRoom.addChild(new Graphics());
  can.position.set(800, 266);
  const rim = { color: 0x512e29, width: 4 };
  can.ellipse(42, 95, 39, 7).fill({ color: 0x482629, alpha: .2 })
    .roundRect(13, 22, 58, 71, 10).fill(0xce5846).stroke(rim)
    .roundRect(16, 22, 52, 10, 5).fill(0x512e29)
    .roundRect(23, 39, 6, 37, 3).fill(0xffab79)
    .roundRect(39, 39, 6, 37, 3).fill(0x953c37)
    .roundRect(55, 39, 6, 37, 3).fill(0x953c37)
    .roundRect(28, 85, 28, 11, 4).fill(0xffdfaa).stroke(rim);
  trashLid = can.addChild(new Graphics());
  trashLid.position.set(10, 22);
  trashLid.roundRect(21, -18, 22, 12, 5).fill(0xffdfaa).stroke(rim)
    .roundRect(-3, -10, 70, 15, 6).fill(0xff8460).stroke(rim);

  tools.set('knife', sprite('knife', KNIFE[0], KNIFE[1], KNIFE[2], kitchenRoom));
  rect('knife', KNIFE[0] - 8, KNIFE[1] - 6, KNIFE[2] + 16, 94);
  itemLabel('knife', 'Knife', KNIFE[0] + 40, KNIFE[1] + 62);

  SLOT_X.forEach((x, i) => {
    const slot = new Graphics()
      .roundRect(0, 0, PLATE_W, PLATE_H, 24)
      .fill({ color: 0xfff3d9, alpha: 0.55 })
      .stroke({ width: 2, color: 0xb87c52, alpha: 0.65 })
      .moveTo(PLATE_W / 2 - 10, PLATE_H / 2).lineTo(PLATE_W / 2 + 10, PLATE_H / 2)
      .moveTo(PLATE_W / 2, PLATE_H / 2 - 10).lineTo(PLATE_W / 2, PLATE_H / 2 + 10)
      .stroke({ width: 4, color: 0xb87c52, cap: 'round' });
    slot.position.set(x, SLOT_Y);
    kitchenRoom.addChild(slot);
    rect(`slot${i}`, x, SLOT_Y, PLATE_W, PLATE_H, { drop: ['toast', 'plate', 'bread', 'panegg'] });
    rect(`plate${i}`, x, SLOT_Y, PLATE_W, PLATE_H, { on: () => !!dayRef().slots[i] });
    rect(`slice${i}`, x + SLICE.x, SLOT_Y + SLICE.y, SLICE.w, SLICE.h, { on: () => !!dayRef().slots[i] });
  });
  for (const c of kitchenRoom.children) c.cullable = true;
  fxLayer = kitchenRoom.addChild(new Container());
  crumbs = fxLayer.addChild(new Particles(art.tex('crumb')));
}

/** Plates in the kitchen's slot i sit here, in kitchen-room units. */
export const slotPos = (i: number): Pt => [SLOT_X[i]!, SLOT_Y];

const toRoom = (px: number, py: number): Point => kitchenRoom.toLocal(new Point(px, py));

export function ding(i: number): void {
  const s = toasters[i];
  if (!s) return;
  void s.tv.ding();
  for (let k = 0; k < 7; k++) crumbs.spawn(TOASTER_X + 54 + k * 3, TOASTER_Y + 8, { vx: (k - 3) * 30, vy: -120 - (k % 3) * 30, ay: 420, spin: 6, life: 0.8, size: 0.9 });
}

/** Crumbs and a streak where the knife went; screen coordinates in. */
export function cutFx(x0: number, y0: number, x1: number, y1: number): void {
  const a = toRoom(x0, y0);
  const b = toRoom(x1, y1);
  void swipe(fxLayer, a.x, a.y, b.x, b.y);
  for (let k = 0; k < 6; k++) crumbs.spawn((a.x + b.x) / 2, (a.y + b.y) / 2, { vx: (k - 3) * 25, vy: -90 - (k % 3) * 25, ay: 400, spin: 5, life: 0.7, size: 0.8 });
}

// Reuse the painted plate on pickup. Replaying hundreds of stroke samples into
// new render textures here used to stall the first frame of a drag.
function plateCopy(p: Plate): Container {
  const view = plateView(p);
  if (!view) return new PlateView(p);
  const texture = app.renderer.generateTexture({
    target: view, frame: new Rectangle(0, 0, PLATE_W, PLATE_H), resolution: 1,
  });
  const copy = new Sprite(texture);
  copy.once('destroyed', () => texture.destroy(true));
  return copy;
}

/** A copy of the plate rises off the counter while the model has already moved it to the tray. */
export function flyUp(p: Plate, slot: number): void {
  const v = plateCopy(p);
  v.position.set(SLOT_X[slot]!, SLOT_Y);
  kitchenRoom.addChild(v);
  void sendUp(v).then(() => v.destroy());
}

// ---- what the finger carries ----
const hot = dragLayer.addChild(new Graphics());
hot.visible = false;
export function drawHot(box: { x: number; y: number; width: number; height: number } | null): void {
  hot.visible = !!box;
  hot.clear();
  if (!box) return;
  const s = scale();
  hot.roundRect(box.x / s - 3, box.y / s - 3, box.width / s + 6, box.height / s + 6, 12).stroke({ width: 3, color: 0xff7a8c });
}

export type GhostKind = 'bread' | 'egg' | 'toast' | 'panegg' | 'plate' | 'landed';
let lifted: Container | null = null;
const origins = new WeakMap<Container, Point>();

/** The thing under the finger. It is centred on its own origin. */
export function ghostFor(kind: GhostKind, plate?: Plate, doneness = 0, eggFrame = 'egg-frying'): Container {
  const g = new Container();
  if (kind === 'plate' || kind === 'landed') {
    const v = plateCopy(plate!);
    const k = kind === 'landed' ? 0.55 : 1;
    v.scale.set(k);
    v.pivot.set(PLATE_W / 2, PLATE_H / 2);
    g.addChild(v);
  } else if (kind === 'egg' || kind === 'panegg') {
    const e = sprite(kind === 'egg' ? 'egg-whole' : (eggFrame as SpriteName), 0, 0, kind === 'egg' ? Math.max(68, 56 / scale()) : 76, g);
    e.anchor.set(0.5);
  } else {
    const d = new DishView(art, { doneness: doneness / 100, seed: 1 });
    const h = new Container();
    h.scale.set(0.9);
    h.pivot.set(50, 50);
    h.addChild(d);
    g.addChild(h);
  }
  // Concentric translucent ellipses avoid allocating a blur texture on pickup.
  const shadow = new Graphics();
  const r = g.width * 0.42;
  for (const f of [1, 0.82, 0.65]) shadow.ellipse(0, g.height * 0.43, r * f, r * f * 0.22).fill({ color: 0x45251b, alpha: 0.09 });
  g.addChildAt(shadow, 0);
  lifted = g;
  void tween(80, k => {
    if (lifted === g) g.scale.set(1 + 0.08 * k);
  }, EASE.out);
  g.alpha = 0.95;
  return dragLayer.addChild(g);
}

export const moveGhost = (g: Container, px: number, py: number, touch = false): void => {
  const y = touch ? Math.max(32, py - 40) : py;
  g.position.set(px / scale(), y / scale());
  if (!origins.has(g)) origins.set(g, world.toLocal(new Point(px, py)));
};

/** Commit the model on release. Only the fading overlay is in flight.
 * A null target is a miss. Undefined means another effect owns the transition. */
export function settleGhost(g: Container, target: string | null | undefined): void {
  if (lifted === g) lifted = null;
  const origin = origins.get(g);
  const box = target && where(target);
  if (!origin || target === undefined || reducedMotion()) {
    g.destroy({ children: true });
    return;
  }
  const dest = box ? world.toLocal(new Point(
    box.x + box.width * (target?.startsWith('toaster') ? 0.3 : 0.5),
    box.y + box.height * (target?.startsWith('toaster') ? 0.06 : 0.5),
  )) : origin;
  const start = world.toLocal(g.position, dragLayer);
  const size = g.scale.x;
  void tween(box ? 130 : 200, k => {
    if (g.destroyed) return;
    const p = dragLayer.toLocal(new Point(lerp(start.x, dest.x, k), lerp(start.y, dest.y, k)), world);
    g.position.copyFrom(p);
    g.scale.set(lerp(size, target?.startsWith('toaster') ? 0.48 : 1, k));
    g.alpha = 0.95 * (1 - k * k);
  }, EASE.out).then(() => g.destroy({ children: true }));
}

/** Read-only visual telemetry for browser gesture tests. */
export function feelState() {
  return {
    highlighted: hot.visible,
    lift: lifted?.scale.x ?? 0,
    carriedY: lifted ? lifted.y * scale() : null,
    lights: toasters.map(s => s.gauge.lamp.tint),
    progress: toasters.map(s => s.gauge.bar.scale.x),
    plates: day?.slots.map(p => {
      const v = p && plateView(p);
      return v ? [v.x, v.y] : null;
    }) ?? [],
  };
}

/** Make the world match the Day. Cheap: every view only touches what changed. */
export function syncWorld(d: Day, dt: number): void {
  day = d;
  layoutCounter();
  const live = new Set<Plate>();

  // customer
  const c = d.customer;
  if (c) {
    const mood = c.state === 'leaving' ? (c.reaction ?? 'ok') : moodOf(patience(d));
    const key = `${c.animal}-${mood}`;
    if (key !== cust.key) {
      cust.key = key;
      cust.img.texture = art.tex(`customer-${key}` as SpriteName);
    }
  }
  cust.present += ((c ? 1 : 0) - cust.present) * ease(dt, 6);
  cust.box.position.set(cust.home - (1 - cust.present) * 350, 47);
  cust.box.alpha = cust.present;
  counterLayout.hint.visible = d.tray.length === 0;
  d.tray.forEach((p, k) => {
    live.add(p);
    const v = viewFor(p, counterRoom);
    const at = landedPos(k);
    v.scale.set(TRAY_SCALE);
    v.position.copyFrom(at);
  });

  const s = toasters[0];
  if (s) {
    d.toasters.forEach((slot, i) => {
      let toast = s.slices[i];
      if (slot.bread === null) {
        toast?.destroy();
        s.slices[i] = null;
        return;
      }
      if (!toast) {
        toast = s.tv.slot.addChild(new DishView(art, { doneness: slot.bread / 100, seed: 3 + i }));
        s.slices[i] = toast;
        toast.scale.set(.56);
        toast.position.set(12 + i * 66, -44);
      }
      if (toast.doneness !== slot.bread / 100) toast.doneness = slot.bread / 100;
      toast.y = lerp(toast.y, slot.on ? -3 : -44, ease(dt, 18));
    });
    const t = d.toasters.find(slot => slot.on) ?? d.toasters.find(slot => slot.poppedAt !== null) ?? d.toasters[0]!;
    const { lamp, check, bar } = s.gauge;
    check.visible = t.poppedAt !== null;
    lamp.tint = check.visible ? 0x8ae6a8 : t.on ? 0xe94a40 : 0xa68170;
    bar.scale.x = Math.min(1, (t.bread ?? 0) / LEVELS[t.dial]!.target);
    if (t.on !== s.on) {
      s.on = t.on;
      void s.tv.setLever(t.on);
      s.tv.heating(t.on);
    }
    if (t.dial !== s.dial) {
      s.dial = t.dial;
      void s.tv.setDial(DIAL_TURN[t.dial]);
      s.words.forEach((w, n) => {
        w.alpha = 1;
        const selected = n + 1 === t.dial;
        w.style.fill = selected ? 0xfffaf2 : 0x4a2f22;
        w.style.stroke = { color: selected ? 0x204e43 : 0xfff3d9, width: selected ? 5 : 2 };
        w.scale.set(selected ? 1 : 0.88);
      });
    }
  }

  // pans
  d.pans.forEach((p, i) => {
    const s = pans[i];
    if (!s) return;
    if (p.egg !== null && !s.egg) {
      s.egg = kitchenRoom.addChild(new PanEgg(art));
      s.egg.position.set(PAN_X[i]! + 12, 56);
      s.stage = 'runny';
      void s.egg.crack(fxLayer, 389, 100);
    }
    if (p.egg === null && s.egg) {
      s.egg.done();
      s.egg.destroy();
      s.egg = null;
    }
    if (p.egg !== null && s.egg) {
      const st = eggStage(p.egg);
      if (st !== s.stage) {
        s.stage = st;
        if (st !== 'runny') void s.egg.setStage(st);
      }
    }
    const word = p.egg === null ? 'drop an egg' : { runny: 'frying…', ready: 'ready!', crispy: 'crispy', burnt: 'burnt' }[eggStage(p.egg)];
    if (d.pans[i] && s.cap.text !== word) s.cap.text = word;
  });

  // plates in the kitchen
  d.slots.forEach((p, i) => {
    if (!p) return;
    live.add(p);
    const v = viewFor(p, kitchenRoom);
    v.position.set(SLOT_X[i]!, SLOT_Y);
  });
  plateViews.forEach((v, p) => {
    if (!live.has(p) && !v.destroyed && v.parent) {
      v.destroy();
      plateViews.delete(p);
    }
  });

  ring.visible = false;
  for (const [name, s] of tools) {
    const on = !!ui.tool && (ui.tool.kind === 'knife' ? 'knife' : `tub:${ui.tool.name}`) === name;
    const y0 = name === 'knife' ? KNIFE[1] : TUBS[name.slice(4) as keyof typeof TUBS][1];
    s.y = lerp(s.y, on ? y0 - 8 / scale() : y0, ease(dt, 20));
    if (on) {
      ring.visible = true;
      ring.position.set(s.x, s.y);
      ring.clear().roundRect(-3, -3, s.width + 6, s.height + 6, 18).stroke({ color: 0xffffff, width: 4 });
    }
  }
}
