# Task 051 (logic): Visible café upgrades

**Goal:** owning an upgrade shows on the stations (wider knife, comfy chairs, longer-hours sign, second pan), so spending feels real.
**Flag:** `upgradesVisible`. **Folder:** `src/features/upgrades/`. **Lane:** C. **Needs owner "ship" to turn on.**
**Logic:** read `progress.owned`; expose `visibleUpgrades(): {id, slot}[]` with slot names `knife|chairs|hours|pan2`; draw a `placeholder(name)` into mount `cafe-front` per owned upgrade; after buying, play a one-time `upgradeBought` event for later art/sound. No new prices: existing UPGRADES stay as they are. New upgrades (if any) = owner numbers, not in this task.
**Done when:** unit tests (nothing owned → nothing drawn; each owned id → its slot; flag off → nothing); screenshot with all 4 owned (placeholders).
**Matching Codex art task:** `A-051-art` replaces each placeholder with real art for each slot; Start-after: this merged.
