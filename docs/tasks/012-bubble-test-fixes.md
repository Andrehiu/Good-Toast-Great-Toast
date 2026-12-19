# Task 012: Speech bubble test proves what it claims (revision of 002, PR #9)

**Goal:** the bubble test checks the truly longest order and riddle, checks the text stays inside the bubble, and runs in CI.

**Branch:** continue `codex/002-speech-bubble` (PR #9); push only this branch

**Files you may touch:**
- `tests/live/bubble.spec.ts`
- `package.json` (the `live` script only)

**Files you must not touch:**
- Everything else, notably `src/`, `.github/`

**Done when:**
- The test finds the longest plain line and the longest riddle by enumerating recipes, levels, cuts and 1-3 items (and enough seeds for riddle wording), instead of trusting a hand-picked seed; it logs the winning lengths.
- Besides the bubble box staying inside 844×390, it asserts `#say` text does not overflow its box (`scrollHeight <= clientHeight` and `scrollWidth <= clientWidth`).
- `bubble.spec.ts` is added to the `live` script so CI runs it.
- `npx playwright test tests/live/bubble.spec.ts --trace off`, `npm run typecheck` and `npm run build` pass.

**Proof:** the test output with the logged lengths, and the screenshot of the longest riddle.

**Report back:** reply on PR #9 with what changed, the commands you ran with results, and what you did not do.
