# Task 001: Close the .gitignore gaps

**Goal:** secrets and personal settings can never be committed by accident.

**Branch:** `codex/001-gitignore`, from the latest `main`; push only this branch

**Files you may touch:**
- `.gitignore`

**Files you must not touch:**
- Everything else

**Done when:**
- `.env`, `.env.*`, `*.pem`, `*.key`, `secrets/` and `.claude/settings.local.json` are ignored
- `git check-ignore -v` confirms each one (paste the output in your report)
- `npm run privacy` passes

**Out of scope:**
- Removing anything already tracked

**Report back:** what changed, the commands you ran with results, and what you did not do.
