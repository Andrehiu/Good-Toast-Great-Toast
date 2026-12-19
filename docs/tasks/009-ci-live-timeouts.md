# Task 009: Make CI's live tests reliable

**Goal:** `npm run qa` on GitHub Actions passes on a healthy main, so a red check means a real regression again.

**Branch:** `codex/009-ci-live-timeouts`, from the latest `main`; push only this branch

**Files you may touch:**
- `playwright.config.ts`
- `tests/live/play.spec.ts`
- `tests/live/perf.spec.ts`
- `tests/live/driver.ts`

**Files you must not touch:**
- Everything not listed above, notably `tests/live/bot.ts` (task 005 owns it), `.github/` (owner only), `src/`, `.claude/`, `prototypes/`

**Background:** qa has failed on the last 6 commits on main. The failing test varies: `play.spec.ts` (150 s timeout, "browser has been closed") or `perf.spec.ts` (240 s timeout at 4x CPU throttle). Unit tests and the other live specs pass. Suspect: Playwright's default workers run the heavy specs in parallel on a 4-vCPU runner with software GL.

**Done when:**
- The cause is named with evidence (for example the timings with 1 worker versus the default).
- The fix is in config or test setup (for example `workers: process.env.CI ? 1 : undefined`, or longer timeouts justified by measured CI durations), not by loosening what a test asserts.
- No test is skipped, disabled or quarantined, and the perf p95 target stays at 20 ms; if perf cannot pass on CI's software GL, say so with numbers and propose an option for the owner instead of changing the target.
- qa is green on three consecutive CI runs of the PR (re-run the workflow, do not push empty commits).

**Proof:** links to the three green runs, and the before and after test durations.

**Out of scope:**
- Workflow changes in `.github/`, game code

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
