// The save lives in localStorage on this device only. Storage can be missing or full (private windows), so every call is guarded.
import { SAVE_KEY, parse, serialize } from '../game/save';
import { isTip, type Tip } from '../game/hints';
import type { Progress } from '../game/types';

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

export function saveProgress(p: Progress): void {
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
    saveProgress(parse(localStorage.getItem(SAVE_KEY)));
  } catch {
    /* memory only */
  }
}
