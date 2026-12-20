# Task 023: Fun simulator (measure the gameplay before tuning it)

**Goal:** a headless simulator plays days 1–10 with a human-like model player and reports where the game is boring (idle waiting) or overwhelming (too many things due at once), so the owner can tune fun with numbers.

**Branch:** `codex/023-fun-sim`, from the latest `main`; push only this branch. Runs in parallel with 022 and 016: new files only.

**Files you may touch (all new):**
- `src/game/sim.ts`, `src/game/sim.test.ts`
- `docs/sim-report.md`

**Files you must not touch:**
- Every existing file, notably `src/game/content.ts`, `package.json`, `src/ui/`, `tests/live/`, `.github/`

**Rules:**
- Drive only the public functions in `src/game/day.ts` and `src/game/kitchen.ts` (`newDay`, `tickDay`, `breadToToaster`, `reply`, `serve`, …); no UI.
- Model player: 250 ms reaction per action, 0.6–1.5 s per drag, 2 s per full spread, reads a riddle in 3 s, says "Huh?" on riddle tier ≥ 2 half the time. One action at a time (one pair of hands).
- Fixed seeds; the same seed gives the same report.

**Report per day (1–10), 5 seeds each, median:**
- Orders served, % Perfect/Good/Okay, coins.
- Idle %: share of the day the player has nothing useful to do (only waiting on a timer or for a customer).
- Peak load: most actions due within any 5 s window.
- Longest idle stretch (s) and when it happens.
- Burnt toasts and late serves.

**Done when:**
- `npx vitest run src/game/sim.test.ts` passes: determinism (same seed → same report), the model never acts faster than 250 ms, and a day ends with the summary reached.
- `docs/sim-report.md` holds the table for days 1–10 and 3 plain findings, e.g. "day 3 idle 45%: the toaster wait has nothing to fill it".
- `npm run typecheck`, `npm test`, `npm run build` pass. (No release run needed: no existing `src/` file changes.)

**Proof:** the report table in the PR.

**Out of scope:** changing any number or rule; tuning comes in a later task with owner OK.

**Report back:** open a PR to `main`, then reply on it with the findings, commands run with results, and what you did not do.
