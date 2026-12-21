// What the screen knows besides the game: which room, the picked tool, painted strokes. The game itself lives in Day and Progress.
import type { Day, Progress, Spread, SpreadLayer, Topping } from '../game/types';
import { newProgress } from '../game/shop';

export type Tool = { kind: 'spread'; name: Spread } | { kind: 'top'; name: Topping } | { kind: 'knife' };
export type Stroke = [number, number][];

export const ui: {
  progress: Progress;
  day: Day | null;
  tool: Tool | null;
  /** The smooth brush paths drawn on each spread layer; the game scores the grid cells instead. */
  strokes: WeakMap<SpreadLayer, Stroke[]>;
} = { progress: newProgress(), day: null, tool: null, strokes: new WeakMap() };

export const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing`);
  return el;
};

export const vh = (): number => innerHeight / 100;

export const currentDay = (): Day => {
  if (!ui.day) throw new Error('no day is running');
  return ui.day;
};

export const popupOpen = (): boolean => ['over', 'book', 'tk', 'rv'].some((k) => $(k).style.display === 'grid');

/** Width of the page as laid out (what the HUD uses). On some phones innerWidth is wider than this, which cut the kitchen's right side off. */
export const viewW = (): number => document.documentElement.clientWidth || innerWidth;
