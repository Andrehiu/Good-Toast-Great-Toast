# Task 058 (logic addendum): Toast Atlas

Art/UI stays with Codex (`058-toast-atlas.md`). Claude builds logic + placeholder list.
**Flag:** `atlas` (add to `FlagId` in `src/features/flags.ts`, off). **Folder:** `src/features/atlas/`. **Lane:** C. **Needs owner "ship".** Start after: 057 logic merged (done).
**Logic:** record of every recipe/topping combination the player has served at least once, in extras (`atlas: string[]` of keys, max 200, deduped). Listen to `customerServed`. API: `discovered()`, `total()` (from RECIPES, no new content), `isNew(key)`. Show a one-time `placeholder('New!')` in mount `hud` on first discovery. Old save → empty.
**Done when:** unit tests (dedupe, cap, old save, flag off → nothing).
