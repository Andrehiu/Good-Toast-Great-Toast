**Done by the orchestrator on 2026-12-19 (owner asked to fix CI noise); do not start.**

# Task 013: Perf test uses a CI regression budget (owner decision, option A)

**Goal:** the perf test keeps the 20 ms p95 target on real devices and locally, and on GitHub's GPU-less runners guards against regressions with a 60 ms budget instead of failing every run.

**Branch:** `codex/013-perf-ci-budget`, from the latest `main`; push only this branch

**Files you may touch:**
- `tests/live/perf.spec.ts`

**Files you must not touch:**
- Everything else, notably `playwright.config.ts`, `.github/`, `src/`

**Background:** with one worker (PR #8) CI measured p95 = 50 ms at 4x CPU throttle on software GL; the owner chose a CI-only budget of 60 ms. The phone plays smoothly.

**Done when:**
- `perf.spec.ts` asserts p95 < 20 ms by default and p95 < 60 ms when `process.env.CI` is set, with a one-line comment giving the reason and the 50 ms CI measurement.
- The test prints the measured p50 and p95 every run, so drift is visible in CI logs.
- Nothing else in the test changes (same throttle, same scene, same sample size).
- Locally (`CI` unset) the test behaves exactly as before.

**Proof:** the CI log line with p50/p95 from the PR's run.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
