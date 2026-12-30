# Task 075: Whole-game audit, ten fixes

**Goal:** fix the ten findings that hurt players most, without changing balance, economy or gameplay. Owner asked for one branch and no PR.
**Branch:** `claude/audit-top10`, from `main` at 9f0164e.
**Flags:** no feature flag changed.

| # | Was | Now | Test (seen failing on `main`) |
|---|---|---|---|
| 1 | Tapping Waffle mid-day saved the running day as finished; a reload skipped it | A mid-day save leaves the running day and its new regular out | `src/ui/persist.test.ts` |
| 2 | An update could store an old `index.html` (blank page), dropped the art needed offline, and wiped other games' caches on the same address | Page files are checked with the server, unchanged art moves over, only `gtgt-` caches go | `tests/unit/service-worker.test.ts` |
| 3 | A failed or slow first load left a blank page | A loading cover in `index.html`, then a message and "Try again", even when the game script itself does not arrive | `src/ui/boot.test.ts` |
| 4 | A finished (cut) toast could not be picked up by the toast while a tool was in hand; a spread started just off the toast grabbed the plate | Cut toast always drags; spreads may start 8 px outside | `tests/unit/input.test.ts` |
| 5 | A plate dropped on a customer who has not been answered said "Wait for an order" | "Accept the order first" | `tests/unit/input.test.ts` |
| 6 | The first toast of a two-toast order showed "+$0.00" | "Perfect! · 1 more to go" | `tests/unit/input.test.ts` |
| 7 | Cheese and avocado hints, and the how-to card, taught gestures that do nothing | They name the gesture that works; avocado has its own tip | `src/game/hints.test.ts`, `tests/unit/gesture-words.test.ts` |
| 8 | Every cut toast leaked two render textures (about 1.8 MB at resolution 2) | Freed with the toast | `src/art/pixi/dish.test.ts` |
| 9 | Start-up waited for the counter and regulars atlases, which nothing draws | Only the kitchen atlas loads (164 KB less at 2x) | `src/ui/stage.test.ts` |
| 10 | Four live specs were in no script; one had the old bread price | All four run in `npm run release`; a unit test keeps it so | `tests/unit/live-scripts.test.ts` |

## Handoff
- **Done:** the ten fixes and their unit tests; typecheck, unit tests, build, budget and privacy pass.
- **Not run:** anything that needs a browser (`npm run live`, `npm run release`, the 10 cases in `art.test.ts`), because the workspace had no Chromium. No screenshots were taken.
- **Next step:** run `npm run qa` and `npm run release` before any merge. Look at the loading cover, the how-to card "Top" and the mid-order text at 844x390.
- **Watch:** `sound.spec`, `tap-send.spec`, `ingredients.spec` and `hud-money.spec` are new to `release`; a first failure there may be an old spec, not a new bug.
