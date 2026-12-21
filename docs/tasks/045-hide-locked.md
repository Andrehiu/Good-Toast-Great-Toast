# Task: Hide locked shelf items until the shop sells them

**Goal:** Hide locked shelf items until the shop sells them. Priority type: quality of life: day-1 clutter.

**Branch:** `codex/045-hide-locked`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/scene.ts`
- `src/ui/views.ts (kitchen shelf only)`
- `src/art/pixi/*`

**Files you must not touch:**
- Everything not listed above, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass; `npm run release` passes (touches `src/`)
- Day 1 shows no 'locked' avocado/cheese and no 'drop an egg / in the shop' captions; they appear on the day the recipe or pan is bought
- Existing tests/live/kitchen.spec.ts geometry checks still pass

**Proof:** Day-1 screenshot and a post-purchase screenshot.

**Out of scope:**
- Changing what the shop sells.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.

Source: playtest list https://claude.ai/artifact/XfMR4cTgdKkKA2aZFsvjFb (owner approved all 7 on 2026-12-21).
