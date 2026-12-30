// The save lives in localStorage on this device only. Storage can be missing or full (private windows), so every call is guarded.
import { SAVE_KEY, parse, serialize } from '../game/save';
import { isTip, type Tip } from '../game/hints';
import type { Day, Progress } from '../game/types';
import { ui } from './state';

export const seenTips = new Set<Tip>();

export function loadProgress(): Progress {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    const tips: unknown = JSON.parse(text ?? 'null')?.tips;
    if (Array.isArray(tips)) tips.filter(isTip).forEach(t => seenTips.add(t));
    return parse(text);
  } catch {
    return parse(null);
  }
}

/**
 * What may be written while `day` is running. Opening a day already counts it and greets any new regular, so a save
 * made before closing time (a Waffle tap, say) must leave both out, or a reload skips that day.
 */
export function committed(p: Progress, day: Day | null): Progress {
  if (!day || day.over) return p;
  return { ...p, day: Math.max(0, p.day - 1), regulars: p.regulars.filter((id) => id !== day.newRegular) };
}

export const saveProgress = (p: Progress): void => write(committed(p, ui.day));

function write(p: Progress): void {
  try {
    const snapshot = { ...p, tips: [...seenTips] };
    localStorage.setItem(SAVE_KEY, serialize(snapshot));
  } catch {
    /* the game still plays without saving */
  }
}

// Write tips against the last committed day. Starting a day already increments
// ui.progress.day and must not accidentally bank an unfinished day on reload.
export function persistTips(): void {
  try {
    write(parse(localStorage.getItem(SAVE_KEY)));
  } catch {
    /* memory only */
  }
}
