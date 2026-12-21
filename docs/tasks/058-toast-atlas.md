# Task 058: Toast Atlas (perfect-toast stamps; owner picked idea 6, 2026-12-21)

**Goal:** every recipe served perfectly at a doneness stamps one page of an atlas, giving skilled players a visible "complete the set" goal.

**Lane:** C (UI; exclusive in src/ui while it runs)

**Start after:** 057 (Regulars' Book) is merged, because the atlas reuses its book screen and save-field pattern.

**Needs owner "ship":** yes (new feature). Stamps are cosmetic: no coins, tips or prices.

**Branch:** `codex/058-toast-atlas`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/**`, `src/style.css`, `index.html` (atlas tab in the book, stamp animation on serve)
- `src/game/save.ts`, `src/game/types.ts` and tests (one optional field for stamps)
- `src/game/atlas.ts` (new: which recipe × doneness pairs exist, stamp rules) and its test
- `src/art/**` (stamp art)
- `tests/live/**`

**Files you must not touch:** `.github/`, `.claude/`, `prototypes/`, `src/game/content.ts` (read only), timers, costs, tips, prices

**Owner intent (you choose how it looks):**
- One page per recipe, one stamp slot per doneness that recipe can be ordered at. Serve that pair as a perfect toast and the slot stamps with a soft thump and a small sparkle.
- Recipes not yet unlocked stay as covered pages, so the player can see how big the set is. The page title shows "5 of 18 stamped".
- Stamps never go away. A burnt toast does nothing to the atlas.
- A gentle completion moment when a page fills (no payout).
- Old saves load with an empty atlas.

**Done when:**
- `npm run qa` and `npm run release` pass.
- Unit tests: a perfect serve stamps once; a repeat does nothing; a non-perfect serve does nothing; old save loads empty.
- 844×390, 44 px targets.

**Proof:** screenshots of the atlas with some stamped and some covered pages, and the stamp moment (mid-animation frame).

**Out of scope:** any reward that changes money, day grades or streaks (separate idea), new recipes, new ingredients.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
