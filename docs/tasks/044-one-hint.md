# Task: One hint at a time; 'Covered ✓' tag stays inside the plate

**Goal:** One hint at a time; 'Covered ✓' tag stays inside the plate. Priority type: quality of life: clutter.

**Branch:** `codex/044-one-hint`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/hints.ts`
- `src/ui/hints.css`
- `src/ui/input.ts (picked-tool line only)`
- `tests/live/hints.spec.ts`

**Files you must not touch:**
- Everything not listed above, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass; `npm run release` passes (touches `src/`)
- Never both the green hint bubble and the grey picked-tool bar at once: the bubble wins, the bar returns after it
- 'Covered ✓' label fully inside the plate bounds at 844×390

**Proof:** hints.spec assertion for single visible hint + screenshot.

**Out of scope:**
- New hints; changing when hints fire.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.

Source: playtest list https://claude.ai/artifact/XfMR4cTgdKkKA2aZFsvjFb (owner approved all 7 on 2026-12-21).
