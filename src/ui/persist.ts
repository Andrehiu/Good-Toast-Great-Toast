// The save lives in localStorage on this device only. Storage can be missing or full (private windows), so every call is guarded.
import { SAVE_KEY, parse, serialize } from '../game/save';
import type { Progress } from '../game/types';

export function loadProgress(): Progress {
  try {
    return parse(localStorage.getItem(SAVE_KEY));
  } catch {
    return parse(null);
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(SAVE_KEY, serialize(p));
  } catch {
    /* the game still plays without saving */
  }
}
