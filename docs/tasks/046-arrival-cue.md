# Task: Customer arrival cue so empty stretches feel alive

**Goal:** Customer arrival cue so empty stretches feel alive. Priority type: quality of life: pacing; start only after 023 report and 024 tuning.

**Branch:** `codex/046-arrival-cue`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/views.ts (counter/kitchen cue only)`
- `src/art/sfx.ts only for an existing sound`

**Files you must not touch:**
- Everything not listed above, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass; `npm run release` passes (touches `src/`)
- About 3 s before a customer appears, a small cue shows on both screens (bell icon plus 'Customer coming'); no change to arrival timing
- Cue never covers the toaster or tray at 844×390

**Proof:** Screenshot of the cue on both screens; test that arrival times are unchanged.

**Out of scope:**
- Any change to arrivals, timers or ramp (that is task 024).

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.

Source: playtest list https://claude.ai/artifact/XfMR4cTgdKkKA2aZFsvjFb (owner approved all 7 on 2026-12-21).
