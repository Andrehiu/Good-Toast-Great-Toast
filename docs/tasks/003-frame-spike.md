# Task 003: Find and fix the first-use frame spike

**Goal:** remove the 1 to 1.5 s freeze seen once per run, so the first toast is smooth.

**Branch:** `codex/003-frame-spike`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/art/sfx.ts`
- `src/ui/sound.ts`
- `src/art/pixi/atlas.ts`
- `tests/live/spike.spec.ts` (new)

**Files you must not touch:**
- Everything else, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- The cause is named with evidence (suspects: a first-use shader compile or a sound decode)
- The worst frame in a full bot day is under 250 ms, measured before and after
- `npx playwright test tests/live/spike.spec.ts --trace off` passes, plus `npm run typecheck` and `npm run build`

**Note:** perf numbers on a busy or shared machine are unreliable; rerun a perf failure on its own before trusting it.

**Out of scope:**
- Retuning the game, changing art, the p95 perf target

**Report back:** what changed, the before and after numbers, the commands you ran with results, and what you did not do.

## Handoff

**Done** — The spike test measures the longest gap between animation callbacks before the first plate and across a full bot day. Mesa recorded 4,258 ms before the first plate and 12,072 ms overall. Audio decoding finished between observed spikes. A smaller batch shader showed no clear improvement and was reverted.

**Next step** — Reproduce on a GPU-backed runner and match the worst gap to a renderer trace before changing production code.

**Blockers** — Software GL stalled repeatedly. The default renderer timed out twice waiting for the counter. The cause remains unconfirmed and the worst gap still exceeds the 250 ms target.
