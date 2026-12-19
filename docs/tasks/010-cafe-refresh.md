# Task 010: Café refresh (owner's branch) plus the kitchen layout fixes

**Goal:** land the owner's café refresh (illustrated start screen, roomier counter, smaller world scale) together with the kitchen fixes from 004, as the new base for 005, 007 and 008.

**Branch:** continue `codex/cafe-refresh` (commit 2ec5c94 by the owner); push only this branch. It merges cleanly with main today; merge `main` in if needed, never rebase or force-push.

**Supersedes:** task 004 (issue #2), which is on hold and will be closed when this merges.

**Files you may touch:**
- `src/main.ts`, `src/style.css`, `src/ui/breakfast.svg`, `src/ui/input.ts`, `src/ui/screens.ts`, `src/ui/stage.ts`, `src/ui/views.ts`
- `tests/live/kitchen.spec.ts` (new)
- Existing `tests/live/*.spec.ts` and `tests/live/bot.ts` only where a coordinate assumes the old 390-unit world height, except `play.spec.ts`, `perf.spec.ts` and `driver.ts` (task 009 owns them; if those need a coordinate fix, report it)

**Files you must not touch:**
- Everything not listed above, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`, `playwright.config.ts` (task 009)

**Keep from the branch:** world height 500, the start screen with the "How to play" dialog, knife cuts from a tap anywhere on the plate, `scale()` in pan and edge-scroll, the counter and tray layout.

**Done when:**
- Black toast fixed: `ghostFor` divides doneness by 100 before `DishView` (as `views.ts` does for the toaster slot), so a lifted toast keeps its colour.
- The three doneness words sit on the toaster body, not above it, and stay readable (`contrast.test.ts` passes).
- Bread, Eggs, Knife and tub names are drawn on or overlapping their item, not as a separate line under it.
- Every tap target (dial, lever, toast, tubs, knife, plates, bin) is at least 44 CSS px on its short side at 844×390 with the new scale.
- `pointercancel` clears the current gesture without completing a drop, cut or spread (today it calls `onUp`).
- The start screen fits at 844×390 with no scrolling, and the dialog closes with "Got it".
- `npx playwright test tests/live/kitchen.spec.ts --trace off` passes: lifted-toast pixel is not near-black, labels overlap their items, tap-target sizes, and a cancelled drag leaves the item where it was.
- `npm test`, `npm run typecheck`, `npm run build`, `node scripts/budget.mjs` and `npm run qa` pass (rerun a perf failure on its own; if only the known CI live timeouts fail, say so, task 009 owns them).

**Proof:** kitchen.spec output; 844×390 screenshots of the start screen, the counter and the kitchen with a toast mid-drag.

**Out of scope:**
- HUD size and swipe navigation (005), drop easing and toaster progress (007), hints (008)

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
