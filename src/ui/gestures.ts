// Pointer input turned into game gestures. Pure helpers, so a recorded trace can be tested without a screen.
import type { Cut } from '../game/types';

export type DragKind = 'bread' | 'egg' | 'toast' | 'panegg' | 'plate' | 'landed';
export type Pt = readonly [number, number];

/** What each drop zone accepts (the `data-drop` attribute lists these). */
export const ZONES = {
  toaster: ['bread'],
  pan: ['egg'],
  slot: ['toast', 'plate', 'bread', 'panegg'],
} as const satisfies Record<string, readonly DragKind[]>;

export const accepts = (zone: string, kind: DragKind): boolean => zone.split(' ').includes(kind);

/** The carton and served plates do not accept discard gestures. */
export const binnable = (kind: DragKind): boolean => kind !== 'egg' && kind !== 'landed';

/** A lever swipe needs 20 px of travel, any speed; down pulls it, up pops the slice. */
export function leverSwipe(dy: number): 'down' | 'up' | null {
  return Math.abs(dy) < 20 ? null : dy > 0 ? 'down' : 'up';
}

/** A plate swipe up counts when it travels more than 22% of the screen height. */
export const isSendUp = (startY: number, endY: number, screenH: number): boolean => startY - endY > screenH * 0.22;

/** Measure and draw only the part of a knife swipe inside the toast margin. */
export function knifeStroke(start: Pt, end: Pt, box: { x: number; y: number; width: number; height: number }): readonly [Pt, Pt] | null {
  const margin = 14;
  const dx = end[0] - start[0], dy = end[1] - start[1];
  let enter = 0, exit = 1;
  for (const [origin, delta, min, max] of [
    [start[0], dx, box.x - margin, box.x + box.width + margin],
    [start[1], dy, box.y - margin, box.y + box.height + margin],
  ] as const) {
    if (delta === 0) {
      if (origin < min || origin > max) return null;
      continue;
    }
    const a = (min - origin) / delta, b = (max - origin) / delta;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
    if (enter > exit) return null;
  }
  return [[start[0] + dx * enter, start[1] + dy * enter], [start[0] + dx * exit, start[1] + dy * exit]];
}

/** Require 55% of the slice along a principal axis. Diagonals cross half the diagonal. */
export function knifeSwipe(dx: number, dy: number, width: number, height = width): Cut | 'short' {
  const angle = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI;
  const straight = angle <= 25 + 1e-8 || angle >= 65 - 1e-8;
  const length = straight ? (angle <= 25 + 1e-8 ? width : height) * .55 : Math.hypot(width, height) / 2;
  return Math.hypot(dx, dy) + 1e-8 < length ? 'short' : straight ? 'rect' : 'tri';
}

export const toUnit = (p: Pt, box: { left: number; top: number; width: number; height: number }): [number, number] => [
  Math.max(0, Math.min(1, (p[0] - box.left) / box.width)),
  Math.max(0, Math.min(1, (p[1] - box.top) / box.height)),
];

/** Small thumb offsets count outside a target. Use the nearest edge, never a padded bin. */
export function distanceToBox(x: number, y: number, b: {x:number; y:number; width:number; height:number}): number {
  return Math.hypot(Math.max(b.x - x, 0, x - b.x - b.width), Math.max(b.y - y, 0, y - b.y - b.height));
}

export const roomSwipe = (dx: number, dy: number, width: number): boolean =>
  Math.abs(dx) >= Math.min(96, width * .15) && Math.abs(dx) > Math.abs(dy) * 1.4;

export interface Rect { x: number; y: number; width: number; height: number }
const within = (b: Rect, x: number, y: number): boolean => distanceToBox(x, y, b) === 0;

/**
 * Pick a tap target. A box under the finger wins in list order; otherwise the nearest box within `halo` px,
 * unless the finger is on some other box (a neighbour keeps the tap it is exactly under).
 */
export function pickTap(cands: readonly (readonly [string, Rect])[], others: readonly Rect[], x: number, y: number, halo: number): string | null {
  const exact = cands.find(([, b]) => within(b, x, y));
  if (exact) return exact[0];
  if (!halo || others.some(b => within(b, x, y))) return null;
  let best: string | null = null;
  let gap = halo;
  for (const [n, b] of cands) {
    const d = distanceToBox(x, y, b);
    if (d <= gap && (best === null || d < gap)) { best = n; gap = d; }
  }
  return best;
}

/** Spreading and grating may start this many CSS px outside the toast. */
export const TOAST_HALO = 8;

/**
 * What a touch on a plate does. A cut toast takes no more tools, so it can always be picked up, whatever is in hand.
 * `gap` is the distance from the finger to the toast itself; further out, the rim of the plate drags it.
 */
export function plateTouch(tool: 'knife' | 'spread' | 'top' | null, cut: boolean, gap: number): 'drag' | 'cut' | 'use' {
  if (!tool || cut) return 'drag';
  if (tool === 'knife') return 'cut';
  return gap <= TOAST_HALO ? 'use' : 'drag';
}

/** A tap is a press released within 8 px and under 250 ms; anything longer or further stays a drag. */
export const isTap = (distance: number, ms: number): boolean => distance <= 8 && ms < 250;
