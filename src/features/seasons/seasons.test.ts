import { afterEach, describe, expect, it, vi } from 'vitest';
import { SEASONS, SEASON_DAYS } from './numbers';
import { seasonForDay } from './seasons';

afterEach(() => vi.resetModules());

describe('seasons', () => {
  it('holds a season for SEASON_DAYS days then moves on', () => {
    expect(seasonForDay(1)).toBe(SEASONS[0]);
    expect(seasonForDay(SEASON_DAYS)).toBe(SEASONS[0]);
    expect(seasonForDay(SEASON_DAYS + 1)).toBe(SEASONS[1]);
  });
  it('is stable and cycles after all seasons', () => {
    const len = SEASONS.length * SEASON_DAYS;
    for (let d = 1; d <= len; d++) {
      expect(seasonForDay(d)).toBe(seasonForDay(d));
      expect(seasonForDay(d + len)).toBe(seasonForDay(d));
    }
    expect(SEASONS).toHaveLength(8);
  });
  it('treats day 0 or less as day 1', () => {
    expect(seasonForDay(0)).toBe(SEASONS[0]);
  });
  it('currentSeason is null with the flag off', async () => {
    const { currentSeason } = await import('./seasons');
    expect(currentSeason(3)).toBeNull();
  });
  it('currentSeason returns keys with the flag on', async () => {
    vi.resetModules();
    vi.doMock('../flags', () => ({ isOn: () => true }));
    const { currentSeason } = await import('./seasons');
    const { name: _name, ...keys } = SEASONS[1] as (typeof SEASONS)[number];
    expect(currentSeason(6)).toEqual(keys);
    vi.doUnmock('../flags');
  });
});
