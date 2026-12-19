# Task 014: Bot waits on game state, not the clock

**Goal:** the live bot specs pass on slow CI machines, because the bot waits for the game to reach each state instead of assuming fixed timings.

**Start after:** 010 is merged (it may adjust bot coordinates).

**Branch:** `codex/014-bot-state-waits`, from the latest `main`; push only this branch

**Files you may touch:**
- `tests/live/bot.ts`, `tests/live/driver.ts`, `tests/live/play.spec.ts`, `tests/live/multi.spec.ts`

**Files you must not touch:**
- Everything else, notably `src/` (no test hooks added to the game), `playwright.config.ts`, `.github/`

**Background:** CI runs on 4 slow CPUs with software GL. With one worker, `play.spec` sometimes hits its 150 s timeout and `multi.spec` served 2 of 3 plates (run 50503704200). One run passed all four. The bot's 250 ms reaction time is a wall-clock assumption. Main's CI on 3fb9d6c failed the same way, so it is not 010's scale change (locally with CI=1 and one worker both pass in 1-1.6 min; GitHub needs 2.5 min).

**Leads from the orchestrator's read of `bot.ts`:**
- `startToast` swipes the lever with only 4 move events (12 ms apart) and never checks `toasters[i].on` afterwards; a dropped swipe on a slow runner leaves the slice untoasted, which matches multi's "2 of 3 plates". Verify and retry like the bread load already does.
- `show()` and `panLeft()` wait a fixed 60 ms after a pan gesture; wait for `ui.scroll` to settle instead.
- Check that every action the bot takes (dial, lever, spread, cut, send up, serve) is confirmed by a state change, with at most 3 retries, and log which step retried.

**Done when:**
- Every bot step waits on observable state through `window.__gtgt` (toast popped, plate on slot, customer present) with a bounded wait, instead of fixed sleeps; the 250 ms reaction delay stays as the minimum between actions.
- No assertion is loosened: play still reaches the summary and multi still serves 3 plates; no spec skipped; timeouts unchanged unless a measured CI duration justifies it (state the numbers).
- `npm run live` passes locally 3 times in a row, and qa passes on 2 consecutive CI runs of the PR (re-run the workflow, no empty commits).

**Proof:** links to the green CI runs and before/after spec durations.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
