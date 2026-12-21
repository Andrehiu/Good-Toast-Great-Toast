// Open the game with feature flags on, using the ?flags= override in src/features/flags.ts. Shipped defaults stay off.
import type { Page } from '@playwright/test';
import { FLAG_IDS, type FlagId } from '../../src/features/flags';
import { Driver } from './driver';

export const ALL_FLAGS: readonly FlagId[] = FLAG_IDS;

export const flagsUrl = (flags: readonly FlagId[]): string => `/?flags=${flags.join(',')}`;

export const openWithFlags = (page: Page, flags: readonly FlagId[], opts: { reactionMs?: number } = {}): Promise<Driver> =>
  Driver.open(page, { ...opts, url: flagsUrl(flags) });

export const openWithAllFlags = (page: Page, opts: { reactionMs?: number } = {}): Promise<Driver> =>
  openWithFlags(page, ALL_FLAGS, opts);
