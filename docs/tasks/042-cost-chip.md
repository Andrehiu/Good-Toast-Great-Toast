# Task: Bank never shows negative mid-day: ingredient cost shown as a chip

**Goal:** Bank never shows negative mid-day: ingredient cost shown as a chip. Priority type: quality of life; owner approved 2026-12-21; display only.

**Branch:** `codex/042-cost-chip`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/render.ts`
- `src/ui/views.ts (HUD money only)`
- `src/ui/state.ts if needed`

**Files you must not touch:**
- Everything not listed above, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass; `npm run release` passes (touches `src/`)
- During a day the HUD money shows earnings so far (never below $0.00); ingredient cost appears in the end-of-day tally exactly as today (Ingredients line unchanged)
- End-of-day profit and bank are byte-for-byte equal to before for the same bot day (add a test comparing both)

**Proof:** Test output for equal totals + screenshot of HUD after loading bread.

**Out of scope:**
- Changing any price or reward in src/game/content.ts.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.

Source: playtest list https://claude.ai/artifact/XfMR4cTgdKkKA2aZFsvjFb (owner approved all 7 on 2026-12-21).
