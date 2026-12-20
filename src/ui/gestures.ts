// Pointer input turned into game gestures. Pure helpers, so a recorded trace can be tested without a screen.
import { classifyCut } from '../game/plate';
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

/** Kinds that cost something when dropped in the bin; bread, eggs and served plates are never binned. */
export const binnable = (kind: DragKind): boolean => kind !== 'bread' && kind !== 'egg' && kind !== 'landed';

export const inBin = (clientY: number, screenH: number, kind: DragKind): boolean => binnable(kind) && clientY > screenH * 0.9;

/** A lever swipe needs 20 px of travel, any speed; down pulls it, up pops the slice. */
export function leverSwipe(dy: number): 'down' | 'up' | null {
  return Math.abs(dy) < 20 ? null : dy > 0 ? 'down' : 'up';
}

/** A plate swipe up counts when it travels more than 22% of the screen height. */
export const isSendUp = (startY: number, endY: number, screenH: number): boolean => startY - endY > screenH * 0.22;

/** The knife swipe: too short is refused, otherwise straight = rectangles, diagonal = triangles. */
export function knifeSwipe(dx: number, dy: number, vh: number): Cut | 'short' {
  return Math.max(Math.abs(dx), Math.abs(dy)) < 6 * vh ? 'short' : classifyCut(dx, dy);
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
