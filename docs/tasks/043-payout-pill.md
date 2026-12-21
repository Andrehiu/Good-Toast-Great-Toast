# Task: Payout pop-up readable and not over the customer's face

**Goal:** Payout pop-up readable and not over the customer's face. Priority type: quality of life: feedback.

**Branch:** `codex/043-payout-pill`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/views.ts (feedback pop only)`
- `src/art/motion.css`
- `src/art/sfx.ts only if a coin sound already exists`

**Files you must not touch:**
- Everything not listed above, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass; `npm run release` passes (touches `src/`)
- 'Perfect! +$X' shows in a high-contrast pill (text contrast >= 4.5:1, existing contrast test extended) floating from the tray up, never covering the customer's eyes/mouth region
- Works for all customers (bear, cat, bunny)

**Proof:** 844×390 screenshots with each customer.

**Out of scope:**
- New sound assets.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.

Source: playtest list https://claude.ai/artifact/XfMR4cTgdKkKA2aZFsvjFb (owner approved all 7 on 2026-12-21).
