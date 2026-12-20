# Task 022: Make PR #17 (touch candidate) the new base (owner decision)

**Goal:** bring PR #17 up to date with main and make it pass every check, so it can merge as the base for the remaining work.

**Branch:** continue `codex/021-touch-release` (PR #17); merge `main` into it (no rebase, no force-push); push only this branch

**Files you may touch:** everything PR #17 already touches, plus `tests/live/bot.ts` and `tests/live/driver.ts`

**Files you must not touch:** `.github/`, `.claude/`, `prototypes/`, economy numbers in `src/game/content.ts`, `docs/backlog.md`

**Keep from main when merging (main wins these conflicts):**
- `package.json`: the `live` (fast, CI) and `release` (full bot days, `--workers=1`) split. Add `touch.spec.ts`, `feel.spec.ts`, `hints.spec.ts` and `days.spec.ts` to `release`, or to `live` only if each finishes in under 20 s on CI. Drop `qa:release`.
- `AGENTS.md` and `docs/task-template.md` as on main.
- `tests/live/bot.ts` and `tests/live/driver.ts`: start from main (PR #14 was reverted because every bot day timed out at `bot.ts:75`, waiting for bread in the toaster). Re-add only what the new specs need, one change at a time, re-running `play.spec.ts` after each.

**Also fix (found in your touch QA notes):**
- The customer highlights during a plate drag only while releasing there would actually serve.
- The day banner never blocks taps on the reply buttons (check 667×375 and 844×390).
- Patience does not drain while the rotate-to-landscape overlay blocks play.

**Done when:**
- PR #17 merges cleanly into main; CI (`npm run qa`) is green on it.
- `npm run release` passes twice in a row on your machine with the merged code; paste both outputs (perf numbers reported, not judged, in a GPU-less workspace).
- `touch.spec`, `feel.spec`, `hints.spec` and `days.spec` pass.
- The three fixes above each have a test.

**Proof:** CI link, both release outputs, and 844×390 screenshots of a first-order hint and a carried item above the thumb.

**Report back:** reply on PR #17 with what changed, the commands you ran with results, and what you did not do.
