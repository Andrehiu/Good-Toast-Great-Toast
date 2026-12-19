# Task 007: Interaction feel (snapping drops, lift, machine state)

**Goal:** every drag and drop feels physical and the toaster shows its own state, so the player never wonders what happened.

**Start after:** 004 and 005 are merged (same files).
Now: after 010 and 005. From the Codex review on issue #5: a room swipe must only start on a touch nobody else claimed (never during a knife swipe or a drag), drops commit at once and only animate the last short distance, and toaster heating versus ready must be readable with sound off and without colour.

**Branch:** `codex/007-interaction-feel`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/views.ts`
- `src/ui/input.ts`
- `src/art/pixi/fx.ts`
- `tests/live/feel.spec.ts` (new)

**Files you must not touch:**
- Everything not listed above, notably `src/game/` (no rule changes), `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- A lifted item scales to 1.08 and gains a soft shadow within 80 ms; a valid drop eases into its slot in 100-150 ms; an invalid drop eases back to where it came from in about 200 ms.
- A dragged item is drawn about 40 CSS px above the finger so it is never hidden under it; the egg ghost is at least 56 px across (owner playtest: the egg disappears under the finger).
- The selected doneness word on the toaster is clearly marked (bold or highlighted), not only 8% larger.
- While toasting, a progress ring or bar on the toaster body fills from 0 to 100% of the chosen doneness; a small light on the toaster turns green when the slice pops.
- All animation runs on the Pixi ticker (no setTimeout chains) and adds no new textures to the atlas.
- `npx playwright test tests/live/feel.spec.ts --trace off` passes: it checks the ghost scale on lift, that a dropped toast ends exactly on its slot, and that the toaster light changes colour on pop.
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass (rerun a perf failure on its own); bundle stays under 300 KB gzip.

**Proof:** feel.spec output, plus a short note of p95 frame time from perf.spec before and after.

**Out of scope:**
- Close-up panels for precision steps (later task), sounds, new art

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
