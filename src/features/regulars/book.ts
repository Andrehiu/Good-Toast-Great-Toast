// Regulars' book logic: pure data and rules, no DOM. Friendship is counted per animal, 0 to 3 hearts, and never goes down.
import { ANIMALS, RECIPES, REGULARS } from '../../game/content';
import type { Customer, RecipeId } from '../../game/types';

export const MAX_HEARTS = 3;
/** PLACEHOLDER (owner to set): a heart needs the customer's mean plate score at or above this. 1.15 is about "good" (tip +20%) with a small slip allowed. */
export const HEART_MULT = 1.15;

/** PLACEHOLDER cast: the 7 animals that visit today, plus 5 names that have no art or visits yet. Real names and quirks come from the art task. */
const WAITING = ['mouse', 'hedgehog', 'otter', 'duck', 'deer'] as const;
export const CAST: readonly string[] = [...REGULARS.map((r) => r.id), ...ANIMALS, ...WAITING];

export interface Page {
  seen: boolean;
  hearts: number;
  favouriteOrder: RecipeId;
}
export type Book = Record<string, Page>;

/** Stable 32-bit hash (FNV-1a) so the same animal always gets the same favourite. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

export const favouriteFor = (id: string): RecipeId => RECIPES[hash(id) % RECIPES.length]!.id;

const blank = (id: string): Page => ({ seen: false, hearts: 0, favouriteOrder: favouriteFor(id) });
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Whatever was saved becomes a full valid book. Old saves (nothing saved) give every page empty. */
export function repairBook(raw: unknown): Book {
  const src = isObject(raw) ? raw : {};
  const book: Book = {};
  for (const id of CAST) {
    const p = isObject(src[id]) ? (src[id] as Record<string, unknown>) : {};
    const hearts = typeof p.hearts === 'number' && Number.isFinite(p.hearts) ? Math.min(MAX_HEARTS, Math.max(0, Math.floor(p.hearts))) : 0;
    book[id] = { seen: p.seen === true || hearts > 0, hearts, favouriteOrder: favouriteFor(id) };
  }
  return book;
}

/** A finished customer: marks them seen, and adds one heart when their favourite was served well. Returns true if a heart was earned. */
export function settleCustomer(book: Book, c: Pick<Customer, 'animal' | 'items' | 'mults'>): boolean {
  const page = book[c.animal];
  if (!page) return false;
  page.seen = true;
  const finished = c.items.length > 0 && c.items.every((it) => it.done);
  if (!finished || page.hearts >= MAX_HEARTS) return false;
  if (!c.items.some((it) => it.recipe === page.favouriteOrder)) return false;
  const mean = c.mults.reduce((a, b) => a + b, 0) / Math.max(1, c.mults.length);
  if (mean < HEART_MULT) return false;
  page.hearts += 1;
  return true;
}

export const heartsOf = (book: Book, id: string): number => book[id]?.hearts ?? 0;
export const giftsIn = (book: Book): string[] => CAST.filter((id) => heartsOf(book, id) >= MAX_HEARTS).map((id) => `gift:${id}`);
