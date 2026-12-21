// Visible café upgrades (task 051): what the player owns, shown on the stations. Pure logic, no DOM.
import { owns } from '../../game/shop';
import type { Progress } from '../../game/types';

export type UpgradeSlot = 'knife' | 'chairs' | 'hours' | 'pan2';
/** Upgrade id -> station slot. Ids already match today; the table keeps art and shop ids independent. */
export const SLOT_OF: Readonly<Record<UpgradeSlot, UpgradeSlot>> = { knife: 'knife', chairs: 'chairs', hours: 'hours', pan2: 'pan2' };
export const SLOTS = Object.keys(SLOT_OF) as UpgradeSlot[];

export interface VisibleUpgrade {
  id: UpgradeSlot;
  slot: UpgradeSlot;
}

/** One entry per owned upgrade, in shop order. Nothing owned -> empty. */
export const visibleUpgrades = (p: Progress): VisibleUpgrade[] =>
  SLOTS.filter((id) => owns(p, id)).map((id) => ({ id, slot: SLOT_OF[id] }));

/** Ids owned now that were not announced before. Used to fire `upgradeBought` once per purchase. */
export const newlyOwned = (p: Progress, announced: readonly string[]): UpgradeSlot[] =>
  visibleUpgrades(p).map((v) => v.id).filter((id) => !announced.includes(id));

export interface Drawn<T> {
  replaceChildren(...nodes: T[]): void;
}

/** Redraw the layer: one placeholder per owned upgrade. `make` builds the (placeholder) element for a slot. */
export function draw<T>(layer: Drawn<T>, p: Progress, make: (slot: UpgradeSlot) => T): void {
  layer.replaceChildren(...visibleUpgrades(p).map((v) => make(v.slot)));
}
