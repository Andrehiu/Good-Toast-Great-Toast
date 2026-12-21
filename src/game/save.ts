// Saving: Progress as JSON with a version field. Anything read back is repaired, never trusted: a corrupt or old save loads as far as it can.
import { ANIMALS, RECIPES, REGULARS, REVIEWS_KEPT, UPGRADES } from './content';
import { newProgress } from './shop';
import type { Progress, Review } from './types';

export const SAVE_KEY = 'gtgt.save';
export const SAVE_VERSION = 1;

const OWNABLE = new Set<string>([...RECIPES.filter((r) => r.unlock).map((r) => r.id), ...UPGRADES.map((u) => u.id)]);
const REGULAR_IDS = new Set<string>(REGULARS.map((g) => g.id));
const FACES = new Set<string>([...ANIMALS, ...REGULAR_IDS]);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const whole = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

function repairReview(raw: unknown): Review | null {
  if (!isObject(raw)) return null;
  const stars = whole(raw.stars, 5);
  if (stars < 1 || typeof raw.animal !== 'string' || !FACES.has(raw.animal)) return null;
  return {
    animal: raw.animal as Review['animal'],
    stars: stars as Review['stars'],
    text: typeof raw.text === 'string' ? raw.text.slice(0, 200) : '',
    day: whole(raw.day, 100_000),
    toasts: whole(raw.toasts, 3),
    weight: raw.weight === 2 ? 2 : 1,
  };
}

/** Turn whatever was stored into a valid Progress. Never throws. Money is kept to cents and may be negative. */
const EXTRAS_KEYS = 16;
const EXTRAS_BYTES = 4096;

/** Plain JSON only: keep at most 16 keys, each value at most 4 KB once written out. */
function repairExtras(raw: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!isObject(raw)) return out;
  for (const [key, value] of Object.entries(raw)) {
    if (Object.keys(out).length >= EXTRAS_KEYS) break;
    try {
      const text = JSON.stringify(value);
      if (text !== undefined && text.length <= EXTRAS_BYTES) out[key] = JSON.parse(text);
    } catch {
      /* dropped */
    }
  }
  return out;
}

export function repair(raw: unknown): Progress {
  const out = newProgress();
  if (!isObject(raw)) return out;
  if (typeof raw.bank === 'number' && Number.isFinite(raw.bank)) out.bank = Math.round(Math.max(-100_000, Math.min(100_000_000, raw.bank)) * 100) / 100;
  out.day = whole(raw.day, 100_000);
  if (Array.isArray(raw.owned)) out.owned = [...new Set(raw.owned.filter((id): id is string => typeof id === 'string' && OWNABLE.has(id)))];
  if (Array.isArray(raw.regulars)) out.regulars = [...new Set(raw.regulars.filter((id): id is Progress['regulars'][number] => typeof id === 'string' && REGULAR_IDS.has(id)))];
  if (Array.isArray(raw.reviews)) out.reviews = raw.reviews.map(repairReview).filter((r): r is Review => r !== null).slice(0, REVIEWS_KEPT);
  out.extras = repairExtras(raw.extras);
  return out;
}

export const serialize = (p: Progress): string => JSON.stringify({ ...p, version: SAVE_VERSION });

/** Parse stored text; null, empty or broken JSON gives a fresh start. */
export function parse(text: string | null): Progress {
  if (!text) return newProgress();
  try {
    return repair(JSON.parse(text));
  } catch {
    return newProgress();
  }
}
