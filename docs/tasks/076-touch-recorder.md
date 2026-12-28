# Task 076: Record a real thumb and replay it

**Goal:** the owner's own play on his phone becomes the touch test, in place of a guessed thumb in desktop Chromium.
**Branch:** `claude/076-touch-recorder`, from `main` at 77cfc59.

**Files:** `src/ui/touchLog.ts` (new), one line in `src/ui/input.ts`, three in `src/main.ts`, `tests/touch/`, `tests/unit/touch-*.test.ts`, `tests/live/replay.spec.ts`, `tests/live/driver.ts` (type only), `package.json` scripts, `docs/touch-qa.md`, `TESTING.md`, `.gitignore`.
**Not touched:** gestures, hit areas, timing, balance. Players without `?qa` or `#qa` run none of it.

**Done when:**
- The recorder names each touch, its outcome and the reason, with delays and frame gaps, and sends nothing by itself.
- A recording replays through the real input code to the same outcomes in the same places (`tests/unit/touch-replay.test.ts`).
- The score lists the moves that lose the most first tries (`npm run touch:score`).

**Next:** score the owner's first recording, then fix the worst moves in their own task.

## Handoff
- **Done:** all files above, written. The recorder, score and replay tests pass (10 of 10) in a stand-in run: Bun's test runner and a small copy of Pixi's position maths, because the project's packages were not installed.
- **Not run:** `npm ci`, typecheck with the real types, `npm test`, build, size budget, any browser spec, a real phone.
- **Next step:** install, run `npm run typecheck && npm test && npm run build && node scripts/budget.mjs`, then have someone else check the recorder and replay.
