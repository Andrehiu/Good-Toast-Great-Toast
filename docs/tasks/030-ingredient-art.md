# Task 030: Art for eight new ingredients

**Goal:** sprites for the new ingredients in task 031, ready before the recipes are wired in, so the art lane keeps moving while the screens lane works on 027–029.

**Start after:** 026 (butter, PR #18) is merged, because both change `src/art/build-sprites.mjs` and the kitchen atlases.

**Branch:** `codex/030-ingredient-art`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/art/build-sprites.mjs` (new ingredient sprites only), `src/art/sprites/*.svg` (new files), regenerated atlases (`npm run atlas`)
- `src/art/art.test.ts`

**Files you must not touch:** `src/game/**`, `src/ui/**`, existing sprites, `.github/`, `.claude/`, `prototypes/`

**Sprites (pastel clay style, readable at 48 px, recognised by their art, not a text label):**
- Spreads, each as a container on the shelf and as a rubbed layer on toast, drawn to fit the slice like the existing butter and jam: **honey** (glass jar with dipper; layer is golden and see-through, glossy streaks), **peanut butter** (tub; opaque tan layer with soft ridges), **chocolate spread** (jar; glossy dark brown), **cream cheese** (tub; off-white, matte, slightly thick).
- Toppings, each as a small bowl or board on the shelf and as a layer on toast: **banana slices** (5–6 coins in a fan), **strawberry slices** (red halves with seeds), **tomato slices** (2–3 rounds with seeds), **ham** (one folded pink slice).
- Every on-toast layer stays readable on light, golden and extra toast, and toast colour still shows through see-through spreads (see 026).

**Done when:**
- `art.test.ts` covers: every new sprite exists in every atlas scale; each spread layer has the same contrast check as butter (026), and honey and cream cheese still let the toast level show.
- `npm test`, `npm run build`, budget (300 KB gzip) pass. Release not needed (art only).

**Proof:** one 844×390 sheet showing each new container, and each layer on light, golden and extra toast.

**Out of scope:** recipes, prices, shop and layout (task 031).

**Report back:** open a PR to `main`, reply on it with what changed, the commands you ran with results, and what you did not do.
