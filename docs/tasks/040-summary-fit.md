# Task: End-of-day screen fits 844×390 and celebrates a good day

**Goal:** End-of-day screen fits 844×390 and celebrates a good day. Priority type: bug: content clipped; 'Read reviews' unreachable.

**Branch:** `codex/040-summary-fit`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/screens.ts`
- `src/ui/views.ts (summary only)`
- `src/ui/*.css or src/art/tokens.css for summary styles`
- `tests/live/day.spec.ts (assertions only)`

**Files you must not touch:**
- Everything not listed above, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass; `npm run release` passes (touches `src/`)
- At 844×390 and 740×360 every summary element is fully visible or scrollable, including 'Read reviews' and both next-day buttons (test asserts each button's box is inside the viewport)
- Two steps: step 1 result (stars, profit count-up, goal), step 2 Shop and Next day; one 'Continue' button between
- No change to prices, rewards or the bank

**Proof:** 844×390 screenshots of both steps, plus the bounding-box test.

**Out of scope:**
- Redesigning the shop items; new sounds.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.

Source: playtest list https://claude.ai/artifact/XfMR4cTgdKkKA2aZFsvjFb (owner approved all 7 on 2026-12-21).
