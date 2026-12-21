# Task 053 (logic): Helper cook

**Goal:** a hired cook runs one station for you so the player can focus on the others.
**Flag:** `helperCook`. **Folder:** `src/features/cook/`. **Lane:** C. **Needs owner "ship" (gameplay + economy).**
**Logic:** state `{hired: station|null}` in extras. Cook does one job type (default: toast making) on a timer, with skill and wage in `numbers.ts` as `PLACEHOLDER (needs owner)`: `COOK_SKILL`, `COOK_WAGE`, `COOK_HIRE_COST`. Cook never serves a customer wrongly in a way the player can't see: its output goes on the existing plate state, same grading as the player. Pure logic: `cookTick(state, dt)` is deterministic with the seeded rng; the bot day can run with cook on.
**Done when:** unit tests (no cook → no effect; cook makes N items in T; wage deducted once a day; flag off → no change); a bot day with the flag on finishes.
**Matching Codex art:** `A-053-art`: cook character and station pose.
