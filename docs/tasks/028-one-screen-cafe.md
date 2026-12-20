# Task 028: One-screen kitchen with one two-slot toaster (owner decision pending on numbers)

**Goal:** the kitchen fits on one landscape screen with no panning, built around one realistic two-slot toaster, and the toast wait is short enough that it never feels like dead time.

**Reference:** `prototypes/one-screen-kitchen.html`. Measured in the live game (orchestrator bot audit, 2026-12-20): 12 s of each ~30 s order is waiting on the toaster, and 9 pans for 2 orders.

**Supersedes:** 015 (one toaster) and the swipe half of 020 (no panning left to do). The slim-HUD half of 020 is included here.

**Start after:** 027 is merged.

**Branch:** `codex/028-one-screen-cafe`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/game/toaster.ts`, `src/game/kitchen.ts`, `src/game/day.ts`, `src/game/orders.ts`, `src/game/types.ts` and their tests
- `src/game/content.ts`: `TOASTER_COUNT`, `SLOT_COUNT`, `TOAST_SPEED` only, to the values below
- `src/ui/**`, `src/main.ts`, `index.html`, `src/style.css`
- `src/art/build-sprites.mjs` and regenerated atlases (toaster and kitchen layout sprites only)
- `tests/live/**` (bot and specs follow the new layout)

**Files you must not touch:** `.github/`, `.claude/`, `prototypes/`, prices, costs, rewards or other numbers in `content.ts`

**Rules:**
- No panning in the kitchen at 844×390 and 667×375: bread bin, one two-slot toaster, egg carton and pans, every tub, knife, bin, and 2 plates (3 if they fit at 44 px+ targets) are all on screen.
- One toaster body: two slots, one dial, one lever. Load 0, 1 or 2 slices; both toast to the dial setting and pop together; no loading or dial change while down. A light on the toaster goes red while toasting, green when ready, and a bar on the toaster shows progress.
- Every toast in one order has the same doneness (owner decision for 015), so one round serves an order.
- Proposed (owner OK pending): `TOAST_SPEED` 4.4 → 9.0 doneness/s, so golden takes about 6 s instead of 12 s.
- HUD is a thin top strip (time, money, rating, menu), no more than about 8% of screen height.
- The counter view and how serving works stay as now unless 029 changes them.

**Done when:**
- Unit tests: two slices toast together to one dial setting and pop together; a load is refused while toasting; every generated order uses one doneness.
- A live spec at 844×390 and 667×375 asserts every kitchen item's centre is on screen without any pan, and plays one order with real touch.
- The bot still finishes a 1-minute day (`play.spec.ts`).
- `npm run qa` passes; release as in AGENTS.md.

**Proof:** screenshots of the kitchen at both sizes, and play.spec output.

**Report back:** open a PR to `main`, reply on it with what changed, the commands you ran with results, and what you did not do.
