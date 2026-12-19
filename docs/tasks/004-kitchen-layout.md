**Superseded by task 010 (2026-12-19).** Do not start this task.

# Task 004: Kitchen layout pass (black toast, toaster, labels)

**Goal:** the kitchen reads cleanly on a phone: a lifted toast keeps its colour, the toaster is smaller with its settings on it, and ingredient names sit on the items.

**Branch:** `codex/004-kitchen-layout`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/views.ts`
- `tests/live/kitchen.spec.ts` (new)

**Files you must not touch:**
- Everything not listed above, notably `src/ui/input.ts`, `src/ui/scene.ts`, `src/style.css` (task 005 owns them), `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- Black toast is fixed: `ghostFor` passes `doneness` 0-100 straight to `DishView`, which expects 0-1 (compare `views.ts:370`, which divides by 100). Divide by 100 inside `ghostFor`, so `input.ts` stays untouched.
- The three doneness words sit on the toaster body, on or under the dial, not floating in the air above it (`views.ts:223`).
- The toaster is about 25% smaller on screen. Its `toaster`/`dial` hit areas shrink to match and stay at least 44 px tall at 844×390.
- The labels "Bread", "Eggs", "Knife" and the tub names are drawn on or overlapping their item instead of as a separate line beneath it (`views.ts:213-256`), and stay readable (`contrast.test.ts` passes).
- `npx playwright test tests/live/kitchen.spec.ts --trace off` passes. It lifts a golden toast out of the toaster and checks the ghost's centre pixel is not near-black, and checks each label's box overlaps its item's box.
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass (rerun a perf failure on its own).

**Proof:** the kitchen.spec output, plus before and after screenshots of the kitchen at 844×390 with a toast mid-drag.

**Out of scope:**
- HUD, arrows and scrolling (task 005)
- New art or atlas rebuilds

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
