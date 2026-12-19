# Task 018: Recipe card the first time a recipe unlocks

**Goal:** when a new recipe becomes available, the player sees one short card ("Cheesy toast = butter + cheese, golden") before the day starts, instead of only a line in the banner.

**Start after:** 008 (first-time hints) is merged; reuse its seen-set in the save.

**Branch:** `codex/018-recipe-cards`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/screens.ts`, `src/ui/hints.ts`, `src/game/hints.ts` and its test, `src/style.css`
- `tests/live/recipe-card.spec.ts` (new)

**Files you must not touch:**
- Everything else, notably `src/game/content.ts` (recipes and unlock days unchanged), `.github/`

**Done when:**
- On the first day a recipe is unlocked, a card shows its name, a drawn example of the finished toast (reuse `DishView` or the existing dish sprites), its spread and toppings as icons, and its price.
- It appears once per recipe per save, pauses time while open, and closes on one tap anywhere; that tap does not also act on the game.
- "Reset tips" from 008 also resets cards.
- The recipe book stays as the full reference.
- `tests/live/recipe-card.spec.ts` jumps a save to an unlock day and checks the card shows once, pauses the clock, and does not show again after reload.
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass.

**Proof:** spec output and an 844×390 screenshot of one card.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
