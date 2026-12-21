// What the player owns decides the menu, the brush, patience and day length. Each item buys once.
import { BRUSH, BRUSH_WIDE, CHAIRS_PATIENCE, DAY_SECONDS, HOURS_LENGTH, RECIPES, UPGRADES } from './content';
import type { Progress, Recipe, Spread, Topping } from './types';

export const newProgress = (): Progress => ({ version: 1, bank: 0, owned: [], day: 0, reviews: [], regulars: [], extras: {} });

export const owns = (p: Progress, id: string): boolean => p.owned.includes(id);

export const menu = (p: Progress): Recipe[] => RECIPES.filter((r) => !r.unlock || owns(p, r.id));

export const stocked = (recipes: readonly Recipe[], ingredient: Spread | Topping): boolean =>
  recipes.some((r) => (r.spreads as readonly string[]).includes(ingredient) || (r.tops as readonly string[]).includes(ingredient));

export const brushOf = (p: Progress): number => (owns(p, 'knife') ? BRUSH_WIDE : BRUSH);
export const patienceMult = (p: Progress): number => (owns(p, 'chairs') ? CHAIRS_PATIENCE : 1);
export const dayLength = (p: Progress, base = DAY_SECONDS): number => Math.round(base * (owns(p, 'hours') ? HOURS_LENGTH : 1));
export const panCount = (p: Progress): number => (owns(p, 'pan2') ? 2 : 1);

export interface ShopItem {
  id: string;
  name: string;
  desc: string;
  cost: number;
  kind: 'recipe' | 'upgrade';
}

/** Items still for sale, recipes first. */
export function forSale(p: Progress): ShopItem[] {
  const recipes: ShopItem[] = RECIPES.filter((r) => r.unlock && !owns(p, r.id)).map((r) => ({
    id: r.id, name: `Recipe: ${r.name}`, desc: `Sells for $${r.price}`, cost: r.unlock!, kind: 'recipe',
  }));
  const upgrades: ShopItem[] = UPGRADES.filter((u) => !owns(p, u.id)).map((u) => ({ id: u.id, name: u.name, desc: u.desc, cost: u.cost, kind: 'upgrade' }));
  return [...recipes, ...upgrades];
}

export function buy(p: Progress, id: string): boolean {
  const item = forSale(p).find((x) => x.id === id);
  if (!item || p.bank < item.cost) return false;
  p.bank = Math.round((p.bank - item.cost) * 100) / 100;
  p.owned.push(id);
  return true;
}
