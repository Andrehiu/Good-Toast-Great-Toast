// Feature flags. Every feature ships OFF; going live = flip one value here on the owner's "ship".
// A URL override (?flags=cat,photo or ?flags=all) is for tests and dev only and is never saved.
export type FlagId = 'upgradesVisible' | 'seasons' | 'helperCook' | 'photo' | 'cat' | 'regularsBook' | 'looks' | 'atlas';

export const FLAG_IDS: readonly FlagId[] = ['upgradesVisible', 'seasons', 'helperCook', 'photo', 'cat', 'regularsBook', 'looks', 'atlas'];

export const FLAGS: Record<FlagId, boolean> = {
  upgradesVisible: false,
  seasons: false,
  helperCook: false,
  photo: false,
  cat: false,
  regularsBook: false,
  looks: false,
  atlas: false,
};

/** Flags named in a query string such as "?flags=cat,photo". Unknown names are ignored. */
export function parseOverride(search: string): ReadonlySet<FlagId> {
  const raw = new URLSearchParams(search).get('flags');
  if (!raw) return new Set();
  const names = raw.split(',').map((s) => s.trim());
  if (names.includes('all')) return new Set(FLAG_IDS);
  return new Set(FLAG_IDS.filter((id) => names.includes(id)));
}

const override = parseOverride(typeof location === 'undefined' ? '' : location.search);

export const isOn = (id: FlagId): boolean => FLAGS[id] || override.has(id);
