# Task 019: Keep the new equipment, soften the customers (revision of 011, PR #11)

**Goal:** the owner chose option B: keep 011's new tubs and kitchen equipment, but bring back the soft, rounded, cute look on the seven customers while keeping them easy to tell apart.

**Branch:** continue `codex/011-sprite-polish` (PR #11); push only this branch

**Files you may touch:**
- `src/art/build-sprites.mjs` (customer drawing only) and the regenerated sprites and atlases (`npm run atlas`)

**Files you must not touch:**
- Everything else, notably equipment and tub sprites (keep 011's versions), `src/ui/`, `src/game/`, `docs/plan.md`

**Done when:**
- Customer heads use rounded outlines and soft gradients like main had before 011; no faceted or hexagonal head shapes.
- Each animal stays distinct by its features (ears, beak, mask, stripes, accessory), not by angular head shapes.
- All three moods keep their expressions; sprite names, anchors and sizes unchanged.
- `npm test` (art tests), `npm run build` and budget pass.

**Proof:** a before/after sheet of all 21 customer sprites (main, 011 now, after this change) and an 844×390 counter screenshot.

**Report back:** reply on PR #11 with what changed, the commands you ran with results, and what you did not do.
