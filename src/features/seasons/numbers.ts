// OWNER APPROVED 2026-12-21: every name, length, tint and recipe stand-in below is a stand-in, not a final value.
// No price or reward lives here: seasons never change payout.
import type { RecipeId } from '../../game/types';

export const SEASON_DAYS = 5; // OWNER APPROVED 2026-12-21: days per season

export interface SeasonDef {
  id: string;
  name: string; // OWNER APPROVED 2026-12-21
  ticketTint: string; // key for the ticket look, drawn by placeholder now
  decorKey: string; // key for the wall decor
  visitorId: string | null; // key for the visiting customer sprite
  specialRecipeId: RecipeId | null; // existing recipe used as a stand-in for the seasonal special
}

export const SEASONS: readonly SeasonDef[] = [
  { id: 'spring-bloom', name: 'Spring Bloom', ticketTint: 'pink', decorKey: 'blossoms', visitorId: 'bee', specialRecipeId: 'jam' },
  { id: 'sunny-picnic', name: 'Sunny Picnic', ticketTint: 'yellow', decorKey: 'picnic', visitorId: 'duck', specialRecipeId: 'sunny' },
  { id: 'summer-beach', name: 'Summer Beach', ticketTint: 'sky', decorKey: 'shells', visitorId: 'crab', specialRecipeId: 'avoegg' },
  { id: 'monsoon', name: 'Rainy Days', ticketTint: 'grey', decorKey: 'umbrellas', visitorId: 'frog', specialRecipeId: 'butter' },
  { id: 'harvest', name: 'Harvest', ticketTint: 'orange', decorKey: 'pumpkins', visitorId: 'squirrel', specialRecipeId: 'cheesy' },
  { id: 'lantern', name: 'Lantern Nights', ticketTint: 'red', decorKey: 'lanterns', visitorId: 'dragon', specialRecipeId: 'eggcheese' },
  { id: 'winter-cosy', name: 'Winter Cosy', ticketTint: 'white', decorKey: 'snowflakes', visitorId: 'penguin', specialRecipeId: 'butter' },
  { id: 'new-year', name: 'New Year', ticketTint: 'gold', decorKey: 'confetti', visitorId: null, specialRecipeId: null },
];
