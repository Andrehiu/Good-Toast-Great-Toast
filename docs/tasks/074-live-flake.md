# Task 074: Stabilise the flaky live bot-day test

**Goal:** `tests/live/features-on.spec.ts` ("seasons + regularsBook" and the all-flags bot day) must pass reliably under CI load, without hiding real bugs.
**Lane:** D (test-only; auto-ship on green).
**Seen:** `TimeoutError: locator.boundingBox: Timeout 5000ms exceeded` at `tests/live/driver.ts:74` (the click helper) on 2 of ~6 runs with 2 workers; passes alone (1.0 min). Also hit during the 061 merge and the S6 PR.
**Method (two-attempts rule):** first find the shared assumption: does the bot ask for a selector that legitimately isn't on screen yet (customer left, popup covering, layout moved) or is the machine just slow? Run the failing test 10x with `--repeat-each=10 --workers=2`, record which selector times out and what the screen shows (screenshot on failure). Fix the cause: wait for the target to be visible and actionable with a bounded retry, or re-read the state when the target is gone. Do not just raise timeouts and do not skip the test.
**Files you may touch:** `tests/live/**`. **Must not touch:** `src/**` unless the cause is a real game bug (then stop and report).
**Done when:** `--repeat-each=10 --workers=2` on both features-on bot days is 10/10 twice in a row; `npm run qa` green; PR states the cause found and numbers before/after.
