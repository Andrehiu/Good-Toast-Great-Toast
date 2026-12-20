// Toaster: empty -> loaded -> toasting (lever down) -> popped at the dial's target -> 8 s grace -> warms toward burnt.
// All times are closed-form, so one 1 s tick and ten 0.1 s ticks land on the same state.
import { BURNT, DONENESS_MAX, GRACE, TOAST_SPEED, WARM, levelTarget } from './content';
import { EPS } from './rng';
import type { GameEvent, Toaster } from './types';

export const newToaster = (): Toaster => ({ bread: null, on: false, dial: 2, poppedAt: null });

export function loadBread(t: Toaster): boolean {
  if (t.bread !== null) return false;
  t.bread = 0;
  t.on = false;
  t.poppedAt = null;
  return true;
}

export function cycleDial(t: Toaster): boolean {
  if (t.on) return false;
  t.dial = ((t.dial % 3) + 1) as Toaster['dial'];
  return true;
}

export function leverDown(t: Toaster): boolean {
  if (t.bread === null || t.on) return false;
  t.on = true;
  t.poppedAt = null;
  return true;
}

/** Lever up while toasting pops the slice where it is. */
export function leverUp(t: Toaster, now: number, index: number, out: GameEvent[]): boolean {
  if (!t.on) return false;
  pop(t, now, index, out);
  return true;
}

export function emptyToaster(t: Toaster): number | null {
  const d = t.bread;
  t.bread = null;
  t.on = false;
  t.poppedAt = null;
  return d;
}

export const isBurnt = (t: Toaster): boolean => t.bread !== null && t.bread >= BURNT;

function pop(t: Toaster, at: number, index: number, out: GameEvent[]): void {
  t.on = false;
  t.poppedAt = at;
  out.push({ type: 'ding', toaster: index });
}

/** Advance one toaster from `now` to `now + dt`. */
export function tickToaster(t: Toaster, now: number, dt: number, index: number, out: GameEvent[]): void {
  if (t.bread === null) return;
  let cursor = now;
  if (t.on) {
    const target = levelTarget(t.dial);
    const need = Math.max(0, (target - t.bread) / TOAST_SPEED);
    if (need > dt + EPS) {
      t.bread = Math.min(DONENESS_MAX, t.bread + TOAST_SPEED * dt);
      return;
    }
    const spent = Math.min(need, dt);
    t.bread = Math.max(t.bread, target);
    cursor = now + spent;
    pop(t, cursor, index, out);
  }
  if (t.poppedAt === null) return;
  const from = Math.max(cursor, t.poppedAt + GRACE);
  const to = now + dt;
  if (to > from) t.bread = Math.min(DONENESS_MAX, t.bread + WARM * (to - from));
}

/** One physical lever. The least cooked slice determines when the pair pops. */
export function tickSlots(slots: Toaster[], now: number, dt: number, out: GameEvent[]): void {
  let lead: Toaster | undefined;
  for (const t of slots) {
    if (!t.on) tickToaster(t, now, dt, 0, out);
    else if (!lead || t.bread! < lead.bread!) lead = t;
  }
  if (!lead) return;
  tickToaster(lead, now, dt, 0, out);
  for (const t of slots) {
    if (!t.on || t === lead) continue;
    const target = levelTarget(t.dial);
    const elapsed = (lead.poppedAt ?? now + dt) - now;
    t.bread = Math.max(t.bread!, Math.min(target, t.bread! + TOAST_SPEED * elapsed));
    if (lead.poppedAt !== null) {
      t.on = false;
      t.poppedAt = lead.poppedAt;
      tickToaster(t, lead.poppedAt, dt - elapsed, 0, out);
    }
  }
}
