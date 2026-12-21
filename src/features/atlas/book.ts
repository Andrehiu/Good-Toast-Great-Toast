// Toast atlas logic: pure rules, no DOM. A key is one plate the player has served: recipe, toast level, cut.
import { CUTS, LEVELS, RECIPES } from '../../game/content';
import type { OrderItem } from '../../game/types';

/** Most keys kept in the save. Total possible today is RECIPES x LEVELS x CUTS, well under this. */
export const MAX_KEYS = 200;

export const keyOf = (it: Pick<OrderItem, 'recipe' | 'level' | 'cut'>): string => `${it.recipe}:${it.level}:${it.cut}`;

/** Every key that can exist, from existing content only. */
export const ALL_KEYS: readonly string[] = RECIPES.flatMap((r) =>
  LEVELS.flatMap((_, level) => Object.keys(CUTS).map((cut) => `${r.id}:${level}:${cut}`)),
);
const VALID = new Set(ALL_KEYS);

/** Whatever was saved becomes a valid list: strings only, known keys only, no repeats, at most MAX_KEYS. Old saves give []. */
export function repairAtlas(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const k of raw) {
    if (typeof k === 'string' && VALID.has(k) && !out.includes(k)) out.push(k);
    if (out.length >= MAX_KEYS) break;
  }
  return out;
}

/** Adds the key if it is new and there is room. Returns true when this was a first discovery. */
export function discover(list: string[], key: string): boolean {
  if (!VALID.has(key) || list.includes(key) || list.length >= MAX_KEYS) return false;
  list.push(key);
  return true;
}
