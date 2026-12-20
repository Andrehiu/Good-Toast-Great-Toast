# Task 030: Art for the hands-on ingredients

**Goal:** sprites for task 031's ingredients and their in-between states, so the art lane keeps moving while the screens lane works on 027–029.

**Start after:** 026 (butter, PR #18) is merged, because both change `src/art/build-sprites.mjs` and the kitchen atlases.

**Branch:** `codex/030-ingredient-art`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/art/build-sprites.mjs` (new sprites only), new `src/art/sprites/*.svg`, regenerated atlases (`npm run atlas`)
- `src/art/art.test.ts`

**Files you must not touch:** `src/game/**`, `src/ui/**`, existing sprites, `.github/`, `.claude/`, `prototypes/`

**Sprites (pastel clay style, readable at 48 px, recognised by the art, not a text label):**
- **Honey:** glass jar with a wooden dipper on the shelf; on toast, a see-through golden drizzle drawn as soft strokes, with a glossy edge; a small drip shape for honey running off the crust.
- **Banana:** a whole banana on a small wooden board; the board with 1 to 6 coins beside a shrinking banana (6 states); a fan of 4–6 coins as a layer on toast.
- **Cheese:** a box grater on the shelf; grated shreds as a layer on toast, in 3 densities (light, half, full), still showing the toast underneath at light density.
- **Avocado:** a halved avocado on the shelf; on toast, 3 smash states: two halves, chunky, smooth spread (the smooth one reuses the current avocado colour).
- Every on-toast layer stays readable on light, golden and extra toast, and the honey drizzle lets the toast colour show (see 026).

**Done when:**
- `art.test.ts`: every new sprite exists at every atlas scale; the honey and cheese layers pass the same contrast check as butter (026).
- `npm test`, `npm run build`, budget (300 KB gzip) pass. Release not needed (art only).

**Proof:** one 844×390 sheet with each container and each state on light, golden and extra toast.

**Out of scope:** gestures, recipes and layout (task 031).

**Report back:** open a PR to `main`, reply on it with what changed, the commands you ran with results, and what you did not do.
