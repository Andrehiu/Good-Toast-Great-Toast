// Haptics: a tiny wrapper over navigator.vibrate. A no-op where it is missing (iPhone Safari), when
// vibration is switched off in settings, or when the game is muted. The preference lives on this device like gtgt.muted.
import { isMuted } from './sound';

export type Buzz = 'dial' | 'lever' | 'pop' | 'serve' | 'refuse';
/** Milliseconds on, [on, off, on...] for patterns. */
export const PATTERNS: Record<Buzz, number | number[]> = { dial: 8, lever: 15, pop: 25, serve: [10, 30, 10], refuse: 40 };

const KEY = 'gtgt.haptics';
let on = true;
try {
  on = localStorage.getItem(KEY) !== '0';
} catch {
  /* storage is optional */
}

export const hapticsOn = (): boolean => on;

export function setHapticsOn(v: boolean): void {
  on = v;
  try {
    localStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    /* storage is optional */
  }
}

export function buzz(kind: Buzz): void {
  if (!on || isMuted()) return;
  try {
    navigator.vibrate?.(PATTERNS[kind]);
  } catch {
    /* some browsers refuse vibrate without a recent tap */
  }
}
