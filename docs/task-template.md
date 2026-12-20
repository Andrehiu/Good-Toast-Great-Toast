# Task: <short title>

**Goal:** <one sentence: what the player or developer gets>

**Branch:** `codex/<NNN-short-name>` (or `claude/...`), from the latest `main`; push only this branch

**Files you may touch:**
- `<path>`

**Files you must not touch:**
- Everything not listed above, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- `<test command>` passes, plus `npm run typecheck` and `npm run build`
- `npm run release` passes if the task touches `src/` or the bot (CI runs only the fast checks)
- <observable behaviour, e.g. "tapping X on the counter shows Y">

**Proof:** <the test, command output or 844×390 screenshot that shows it is done; "no change needed" also needs this>

**Out of scope:**
- <what not to do, even if it looks related>

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
