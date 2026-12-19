# Task 016: Butter you can see

**Goal:** a spread of butter is clearly visible on toast at phone size, as melted, glossy butter.

**Start after:** 011 (sprite polish) is merged. Can run alongside 015 only if it does not touch the toaster sprites.

**Branch:** `codex/016-visible-butter`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/art/build-sprites.mjs` (spread and butter-related sprites only) and the regenerated atlases
- `src/art/pixi/dish.ts` (how the spread layer is drawn)
- `src/art/art.test.ts`

**Files you must not touch:**
- Everything else, notably toaster sprites (015), `src/ui/`, `src/game/`

**Done when:**
- Butter is a deeper warm yellow with a glossy highlight and soft melted edges, readable on light, golden and extra-dark toast.
- A test samples the spread colour against each toast doneness and asserts a minimum contrast (state the ratio chosen, at least 1.6:1 luminance or a clear hue difference).
- Partly rubbed butter still shows which corners are missing.
- Jam and avocado look unchanged unless the same contrast test fails for them.
- `npm test`, `npm run build`, budget pass.

**Proof:** 844×390 screenshots of buttered toast at light, golden and extra, before and after.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
