// Café looks logic: pure data and rules, no DOM. Looks are cosmetic only; they never touch play.
import { SLOTS, type LookChoice } from './numbers';

/** Chosen choice id per slot id. */
export type Chosen = Record<string, string>;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export const defaults = (): Chosen => Object.fromEntries(SLOTS.map((s) => [s.id, s.choices[0]!.id]));

/** Unlock keys the player holds: book gifts plus `owned:<id>` for every owned item. */
export const unlockKeys = (gifts: readonly string[], owned: readonly string[]): ReadonlySet<string> =>
  new Set([...gifts, ...owned.map((id) => `owned:${id}`)]);

export const isUnlocked = (c: LookChoice, keys: ReadonlySet<string>): boolean => c.unlock === null || keys.has(c.unlock);

/** Whatever was saved becomes a valid choice for every slot. Unknown slots or choices fall back to the default; locked ones stay (a gift never goes away). */
export function repairLooks(raw: unknown): Chosen {
  const out = defaults();
  if (!isObject(raw)) return out;
  for (const s of SLOTS) {
    const v = raw[s.id];
    if (typeof v === 'string' && s.choices.some((c) => c.id === v)) out[s.id] = v;
  }
  return out;
}

/** Pick a look. Returns the new choices, or null when the slot or choice is unknown or still locked. */
export function choose(current: Chosen, slotId: string, choiceId: string, keys: ReadonlySet<string>): Chosen | null {
  const choice = SLOTS.find((s) => s.id === slotId)?.choices.find((c) => c.id === choiceId);
  if (!choice || !isUnlocked(choice, keys)) return null;
  return { ...current, [slotId]: choiceId };
}

/** Plain-words hint for a locked choice. */
export const howToGet = (c: LookChoice): string =>
  c.unlock === null ? '' : c.unlock.startsWith('gift:') ? `Gift from ${c.unlock.slice(5)} (3 hearts)` : `Buy the ${c.unlock.slice(6)} upgrade`;
