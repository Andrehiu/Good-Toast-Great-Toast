// Egg pan: empty -> frying. Stages are by seconds cooked: runny, ready (7 s), crispy (16 s), burnt (24 s).
import { EGG_BURNT, EGG_CRISP, EGG_READY } from './content';
import { EPS } from './rng';
import type { GameEvent, Pan } from './types';

export type EggStage = 'runny' | 'ready' | 'crispy' | 'burnt';

export const newPan = (): Pan => ({ egg: null });

export function eggStage(cooked: number): EggStage {
  const c = cooked + EPS;
  return c < EGG_READY ? 'runny' : c < EGG_CRISP ? 'ready' : c < EGG_BURNT ? 'crispy' : 'burnt';
}

export const eggWord = (cooked: number): string => ({ runny: 'frying…', ready: 'ready!', crispy: 'crispy', burnt: 'burnt' })[eggStage(cooked)];

export function putEgg(p: Pan): boolean {
  if (p.egg !== null) return false;
  p.egg = 0;
  return true;
}

export function takeEgg(p: Pan): number | null {
  const c = p.egg;
  p.egg = null;
  return c;
}

export function tickPan(p: Pan, dt: number, index: number, out: GameEvent[]): void {
  if (p.egg === null) return;
  const before = p.egg;
  p.egg = before + dt;
  if (before + EPS < EGG_READY && p.egg + EPS >= EGG_READY) out.push({ type: 'eggReady', pan: index });
}
