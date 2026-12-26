// Fixed kitchen stage, scaled to the space below the customer hatch.
import { Application, Container, TilingSprite, Culler, Graphics, Rectangle, Text, type Bounds } from 'pixi.js';
import { margin } from '../art/pixi/light';
import { loadArt, type Art } from '../art/pixi/atlas';
import { distanceToBox, pickTap, type DragKind } from './gestures';
import { ui, viewW } from './state';
import { hatchCustomer } from './hatch';

export const H = 500;
/** Width of the kitchen layout, in world units. */
export const KW = 888;

export const app = new Application();
export let art!: Art;
/** Counter room at x = 0; kitchen room starts one screen width to the right. */
export const world = new Container();
export const kitchenRoom = new Container();
/** Above the world, in the same units as the screen scale but with no camera: what the finger carries. */
export const dragLayer = new Container();

export const scale = (): number => innerHeight / H;
export const moving = (): boolean => false;

export function updateCamera(): void {
  const s = scale();
  const hatch = document.getElementById('hatch');
  const y = hatch && !hatch.hidden ? hatch.getBoundingClientRect().bottom : 0;
  const sy = y ? (innerHeight - y - 12) / 410 : s;
  world.scale.set(s, sy);
  world.y = y - sy * 27;
  // One scale for both axes, so stations keep their proportions: fit the kitchen to the width and to the height left under the hatch.
  const u = Math.min(sy, s * Math.min(1, roomW() / KW));
  const kx = u / s;
  const inset = Math.max(0, (roomW() - KW * kx) / 2);
  kitchenRoom.x = inset;
  kitchenRoom.scale.set(kx, u / sy);
  const wall = kitchenRoom.getChildByLabel('kitchen-wall');
  if (wall) { wall.x = -inset / kx; wall.width = roomW() / kx; }
  dragLayer.scale.set(s);
  Culler.shared.cull(world, new Rectangle(0, 0, viewW(), innerHeight));
}
/** Screen width in world units: the counter room is this wide. */
export const roomW = (): number => viewW() / scale();

export async function initStage(host: HTMLElement): Promise<void> {
  // No MSAA: it roughly doubled frame time in software GL, and the sprites are soft-edged already.
  await app.init({ resizeTo: host, resolution: Math.min(devicePixelRatio, 2), autoDensity: true, antialias: false, backgroundAlpha: 0, preference: 'webgl' });
  app.canvas.id = 'stage';
  host.prepend(app.canvas);
  // Customers are page images now (hatch.ts), so the counter and regulars atlases would only slow the first load.
  art = await loadArt(app.renderer, 'kitchen');
  world.addChild(kitchenRoom);
  app.stage.addChild(world, dragLayer);
}

// ---- hit regions: invisible rectangles that say where a thing is, and what may be dropped on it ----
interface Region {
  g: Graphics;
  room: 'counter' | 'kitchen';
  drop: readonly DragKind[];
  on: () => boolean;
}
const regions = new Map<string, Region>();

export function region(parent: Container, name: string, x: number, y: number, w: number, h: number, opts: { drop?: readonly DragKind[]; on?: () => boolean; room?: 'counter' | 'kitchen' } = {}): Graphics {
  const g = new Graphics().rect(0, 0, w, h).fill(0xffffff);
  g.position.set(x, y);
  g.renderable = false; // measured, never drawn: a draw call per region added up
  g.label = name;
  parent.addChild(g);
  regions.set(name, { g, room: opts.room ?? 'kitchen', drop: opts.drop ?? [], on: opts.on ?? ((): boolean => true) });
  return g;
}

/** Forget a room's regions before it is rebuilt. */
export const clearRegions = (room: 'counter' | 'kitchen'): void => regions.forEach((r, n) => r.room === room && regions.delete(n));

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
const toBox = (b: Bounds): Box => ({ x: b.minX, y: b.minY, width: b.maxX - b.minX, height: b.maxY - b.minY });

/** Where a named thing is on screen (CSS pixels), or null when it is not there now. */
export function where(name: string): Box | null {
  if (name === 'cust' || /^cust[01]$/.test(name)) {
    const i = name === 'cust' ? [0, 1].find(j => hatchCustomer(j) === ui.day?.customer) ?? 0 : Number(name.slice(-1));
    const b = hatchCustomer(i) && document.getElementById('seat' + i)?.getBoundingClientRect();
    return b ? { x: b.x, y: b.y, width: b.width, height: b.height } : null;
  }
  if (name.startsWith('label:')) {
    const label = kitchenRoom.getChildByLabel(name, true);
    return label ? toBox(label.getBounds()) : null;
  }
  const r = regions.get(name);
  return r && r.on() ? atLeast(toBox(r.g.getBounds()), name === 'trash' ? 56 : 44) : null;
}

/** Grow a tap target around its centre to a finger-sized minimum (CSS px). The kitchen keeps its proportions, so small phones draw stations smaller than a fingertip. */
function atLeast(b: Box, min: number): Box {
  const w = Math.max(b.width, min);
  const h = Math.max(b.height, min);
  return { x: b.x - (w - b.width) / 2, y: b.y - (h - b.height) / 2, width: w, height: h };
}

/** Invisible padding, in CSS px, around things you tap; drop zones have their own 12 px in dropAt. */
export const TAP_HALO = 8;
const haloed = (n: string): boolean => /^(dial|lever|tub:|knife$)/.test(n);

/** The first of `names` under the point. Order is priority. Tap targets also catch taps within TAP_HALO px. */
export function hit(names: readonly string[], x: number, y: number): string | null {
  const cands: [string, Box][] = [];
  for (const n of names) {
    const b = where(n);
    if (b) cands.push([n, b]);
  }
  const halo = names.some(haloed) ? TAP_HALO : 0;
  const others: Box[] = [];
  if (halo) for (const n of regions.keys()) if (!names.includes(n)) { const b = where(n); if (b) others.push(b); }
  return pickTap(cands, others, x, y, halo);
}

/** The region under the point that accepts this kind of drag. */
export function dropAt(kind: DragKind, x: number, y: number): string | null {
  const day = ui.day;
  if (!day) return null;
  if (kind === 'plate') {
    const customer = hit(['cust0', 'cust1'], x, y);
    if (customer) return hatchCustomer(Number(customer.slice(-1)))?.state === 'waiting' ? customer : null;
  }
  let best: string | null = null;
  let distance = 12;
  for (const [name, r] of regions) {
    if (!r.drop.includes(kind) || !r.on()) continue;
    const gap = distanceToBox(x, y, toBox(r.g.getBounds()));
    if (gap > distance) continue;
    distance = gap;
    const i = Number(name.slice(-1));
    const plate = day.slots[i];
    // An occupied zone blocks snapping through it into a neighbouring zone.
    const valid = name.startsWith('toaster') ? day.toasters[i]?.bread === null && !day.toasters.some(t => t.on)
      : name.startsWith('pan') ? day.pans[i]?.egg === null
      : kind === 'panegg' ? plate && !plate.cut && !plate.tops.includes('egg')
      : !plate;
    best = valid ? name : null;
    if (!gap) break;
  }
  return best;
}

export const names = (prefix: string): string[] => [...regions.keys()].filter((n) => n.startsWith(prefix));

// ---- text ----
export function caption(parent: Container, text: string, x: number, y: number, size = 11): Text {
  const t = new Text({ text, style: { fontFamily: 'Fredoka, system-ui, sans-serif', fontWeight: '700', fontSize: Math.max(14, size), fill: 0x4a2f22, align: 'center' } });
  t.anchor.set(0.5, 0);
  t.position.set(x, y);
  t.alpha = 0.9;
  parent.addChild(t);
  return t;
}
