// The play area: one Pixi application, a world container holding the counter and kitchen rooms side by side.
// Switching rooms and panning the kitchen are camera moves. World units are design pixels: the world is H = 500 high.
import { Application, Container, Culler, Graphics, Rectangle, Text, type Bounds } from 'pixi.js';
import { loadArt, type Art } from '../art/pixi/atlas';
import { EASE, lerp, reducedMotion } from '../art/pixi/fx';
import { distanceToBox, type DragKind } from './gestures';
import { ui } from './state';

export const H = 500;
/** Width of the kitchen layout, in world units. */
export const KW = 888;

export const app = new Application();
export let art!: Art;
/** Counter room at x = 0; kitchen room starts one screen width to the right. */
export const world = new Container();
export const counterRoom = new Container();
export const kitchenRoom = new Container();
/** Above the world, in the same units as the screen scale but with no camera: what the finger carries. */
export const dragLayer = new Container();

export const scale = (): number => innerHeight / H;
/** Screen width in world units: the counter room is this wide. */
export const roomW = (): number => innerWidth / scale();

export async function initStage(host: HTMLElement): Promise<void> {
  // No MSAA: it roughly doubled frame time in software GL, and the sprites are soft-edged already.
  await app.init({ resizeTo: window, resolution: Math.min(devicePixelRatio, 2), autoDensity: true, antialias: false, backgroundAlpha: 0, preference: 'webgl' });
  app.canvas.id = 'stage';
  host.prepend(app.canvas);
  art = await loadArt(app.renderer);
  await Promise.all([art.load('kitchen'), art.load('regulars')]);
  world.addChild(counterRoom, kitchenRoom);
  app.stage.addChild(world, dragLayer);
}

// ---- camera ----
const cam = { x: 0, from: 0, to: 0, t: 1, started: 0 };
const camTarget = (): number => (ui.view ? roomW() : 0);

let preview: number | null = null;
export const moving = (): boolean => cam.t < 1 || preview !== null;
export function previewRoom(dx: number): void {
  preview = Math.max(0, Math.min(roomW(), camTarget() - dx / scale()));
}

/** Slide to a room. Reduced motion jumps. */
export function camTo(view: 0 | 1): void {
  preview = null;
  ui.view = view;
  cam.from = cam.x;
  cam.started = performance.now();
  cam.to = camTarget();
  cam.t = reducedMotion() || cam.from === cam.to ? 1 : 0;
}

/** Run every frame before the render: place the camera, the rooms and the drag layer. */
export function updateCamera(): void {
  if (preview !== null) cam.x = preview;
  else if (cam.t < 1) {
    // Use elapsed time so slow frames cannot leave touch targets sliding after the transition.
    cam.t = Math.min(1, (performance.now() - cam.started) / 260);
    cam.to = camTarget();
    cam.x = lerp(cam.from, cam.to, EASE.inOut(cam.t));
  } else cam.x = cam.to = camTarget();
  const s = scale();
  world.scale.set(s);
  world.x = -cam.x * s;
  // Center the worktop on wider phones. Fit narrower screens without panning.
  const inset = Math.max(0, (roomW() - KW) / 2);
  kitchenRoom.x = roomW() + inset;
  kitchenRoom.scale.x = Math.min(1, roomW() / KW);
  const wall = kitchenRoom.getChildByLabel('kitchen-wall');
  if (wall) {
    wall.x = -inset;
    wall.width = KW + inset * 2;
  }
  dragLayer.scale.set(s);
  // What is off screen is not drawn: a room out of view, and (through the culler) equipment beyond the edge.
  counterRoom.visible = cam.x < roomW();
  kitchenRoom.visible = cam.x > 0;
  Culler.shared.cull(world, new Rectangle(0, 0, innerWidth, innerHeight));
  if (world.x !== lastCam) {
    lastCam = world.x;
    const el = document.getElementById('screens');
    if (el) el.style.transform = `translateX(${-cam.x * s}px)`;
  }
}
let lastCam = NaN;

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
  if (name.startsWith('label:')) {
    const label = kitchenRoom.getChildByLabel(name, true);
    return label ? toBox(label.getBounds()) : null;
  }
  const r = regions.get(name);
  return r && r.on() ? toBox(r.g.getBounds()) : null;
}

const inside = (b: Box, x: number, y: number): boolean => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;

/** The first of `names` under the point. Order is priority. */
export function hit(names: readonly string[], x: number, y: number): string | null {
  for (const n of names) {
    const b = where(n);
    if (b && inside(b, x, y)) return n;
  }
  return null;
}

/** The region under the point that accepts this kind of drag. */
export function dropAt(kind: DragKind, x: number, y: number): string | null {
  const day = ui.day;
  if (!day) return null;
  if (kind === 'landed') {
    const b = where('cust');
    return b && day.customer?.state === 'waiting' && distanceToBox(x, y, b) <= 16 ? 'cust' : null;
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
