import { isOn } from '../flags';
import { SEASONS, SEASON_DAYS, type SeasonDef } from './numbers';

export interface CurrentSeason {
  id: string;
  ticketTint: string;
  decorKey: string;
  visitorId: string | null;
  specialRecipeId: SeasonDef['specialRecipeId'];
}

/** Season for a 1-based day count: SEASON_DAYS days each, cycling through SEASONS. */
export function seasonForDay(day: number): SeasonDef {
  const d = Math.max(1, Math.floor(day));
  return SEASONS[Math.floor((d - 1) / SEASON_DAYS) % SEASONS.length] as SeasonDef;
}

/** Season for a day, or null while the `seasons` flag is off. */
export function currentSeason(day: number): CurrentSeason | null {
  if (!isOn('seasons')) return null;
  const { id, ticketTint, decorKey, visitorId, specialRecipeId } = seasonForDay(day);
  return { id, ticketTint, decorKey, visitorId, specialRecipeId };
}

/** Tags the first customer of a season day with the season's visitor. No rng, no payout change. Returns true if tagged. */
export function offerVisitor(c: { visitor?: string }, day: number, index: number): boolean {
  const id = seasonForDay(day).visitorId;
  if (index !== 0 || !id) return false;
  c.visitor = id;
  return true;
}
