// Plate: bread on a plate, spread painted on a 10x10 grid clipped to the slice shape, toppings, then one cut.
import type { Cut, Plate, Spread, SpreadLayer, Topping } from './types';

export const GRID = 10;

/** The slice is a rounded top over a square bottom, in unit coordinates (y grows downward). */
export const inShape = (x: number, y: number): boolean =>
  y >= 0.4 || (x < 0.38 ? Math.hypot(x - 0.38, y - 0.42) <= 0.4 : x > 0.62 ? Math.hypot(x - 0.62, y - 0.42) <= 0.4 : true);

export const COVER_CELLS: readonly (readonly [number, number])[] = (() => {
  const cells: [number, number][] = [];
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const x = (i + 0.5) / GRID;
      const y = (j + 0.5) / GRID;
      if (inShape(x, y)) cells.push([x, y]);
    }
  }
  return cells;
})();

export const newPlate = (doneness: number, egg: number | null = null): Plate => ({ doneness, spreads: [], tops: [], egg, cut: null });

export const layerOf = (p: Plate, kind: Spread): SpreadLayer | undefined => p.spreads.find((l) => l.kind === kind);

/** Percent of the slice a layer covers, 0 to 100. */
export const coverage = (l: SpreadLayer): number => Math.round((100 * l.cells.length) / COVER_CELLS.length);

/** Start a layer for a spread. Returns the layer and whether it is new (a new layer costs the ingredient). */
export function startSpread(p: Plate, kind: Spread): { layer: SpreadLayer; fresh: boolean } | null {
  if (p.cut) return null;
  const old = layerOf(p, kind);
  if (old) return { layer: old, fresh: false };
  const layer: SpreadLayer = { kind, cells: [] };
  p.spreads.push(layer);
  return { layer, fresh: true };
}

/** Paint one dab of radius `brush` at (x, y) in unit coordinates. Returns the layer's coverage. */
export function paint(layer: SpreadLayer, x: number, y: number, brush: number): number {
  COVER_CELLS.forEach(([cx, cy], idx) => {
    if (Math.hypot(cx - x, cy - y) <= brush && !layer.cells.includes(idx)) layer.cells.push(idx);
  });
  return coverage(layer);
}

/** Paint along a drag: dabs every half brush so a fast swipe leaves no gaps. */
export function paintStroke(layer: SpreadLayer, from: readonly [number, number], to: readonly [number, number], brush: number): number {
  const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (brush / 2)));
  let cov = 0;
  for (let k = 0; k <= n; k++) cov = paint(layer, from[0] + ((to[0] - from[0]) * k) / n, from[1] + ((to[1] - from[1]) * k) / n, brush);
  return cov;
}

/** Remove a layer that was started but never painted (the gesture became a swipe-up). */
export function dropEmptyLayer(p: Plate, layer: SpreadLayer): void {
  if (layer.cells.length === 0) p.spreads = p.spreads.filter((l) => l !== layer);
}

export function addTopping(p: Plate, t: Topping): boolean {
  if (p.cut || p.tops.includes(t)) return false;
  p.tops.push(t);
  return true;
}

export const AVOCADO_TAPS = 5;
export const BANANA_MAX = 6;
export const BANANA_DONE = 4;
export const CHEESE_HALF = 0.5;
export const HONEY_DONE = 70;

/** One tap on a toast: halves first, then four smashes. */
export function smashAvocado(p: Plate): { fresh: boolean; taps: number } | null {
  const started = startSpread(p, 'avocado');
  if (!started) return null;
  const l = started.layer;
  if ((l.mashTaps ?? 0) >= AVOCADO_TAPS) return null;
  l.mashTaps = (l.mashTaps ?? 0) + 1;
  // Progressive visible coverage also gives the grade code a smoothness test.
  l.cells = Array.from({ length: Math.round(l.mashTaps / AVOCADO_TAPS * COVER_CELLS.length) }, (_, i) => i);
  return { fresh: started.fresh, taps: l.mashTaps };
}

/** Accept one mainly vertical motion segment; distance is in toast heights. */
export function grateCheese(p: Plate, dx: number, dy: number): { fresh: boolean; density: number } | null {
  if (p.cut || !Number.isFinite(dx) || !Number.isFinite(dy) || Math.abs(dy) <= Math.abs(dx) || Math.abs(dy) === 0) return null;
  const fresh = addTopping(p, 'cheese');
  p.grated = Math.min(1, (p.grated ?? 0) + Math.abs(dy));
  return { fresh, density: p.grated };
}

/** Count one accepted knife gesture, not individual pointer events. */
export function sliceBanana(coins: number): number {
  return Math.min(BANANA_MAX, Math.max(0, Math.trunc(coins)) + 1);
}

export function addEgg(p: Plate, cooked: number): boolean {
  if (p.cut || p.tops.includes('egg')) return false;
  p.tops.push('egg');
  p.egg = cooked;
  return true;
}

/** Straight swipe = rectangles, diagonal = triangles. */
export const classifyCut = (dx: number, dy: number): Cut => {
  const a = Math.abs(dx);
  const b = Math.abs(dy);
  return Math.min(a, b) / Math.max(a, b, 1e-9) > 0.45 ? 'tri' : 'rect';
};

export function cutPlate(p: Plate, dx: number, dy: number): Cut | null {
  if (p.cut) return null;
  p.cut = classifyCut(dx, dy);
  return p.cut;
}
