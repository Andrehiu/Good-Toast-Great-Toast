# Task 031: Eight new recipes from eight new ingredients (prices pending owner OK)

**Superseded (2026-12-20) by `031-hands-on-ingredients.md`: owner chose fewer, more interactive ingredients introduced one per level. Do not build this one.**

**Goal:** more variety from days 8–30 with no new rules: every new ingredient uses a gesture the player already knows (rub a spread, tap a topping).

**Owner direction (2026-12-20):** no complicated new mechanics, just more ingredients.

**Start after:** 028 (one-screen kitchen) and 030 (ingredient art) are merged.

**Branch:** `codex/031-more-recipes`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/game/types.ts` (new `Spread`, `Topping`, `RecipeId` members), `src/game/content.ts` (new entries only, values below), `src/game/*.test.ts`
- `src/ui/views.ts`, `src/ui/input.ts`, `src/ui/stage.ts` (shelf placement and layers)
- `tests/live/**`

**Files you must not touch:** existing recipe, price, cost or reward numbers; `.github/`, `.claude/`, `prototypes/`, `src/art/` (art comes from 030)

**New ingredients:** spreads `honey`, `peanut`, `choc`, `cream`; toppings `banana`, `strawberry`, `tomato`, `ham`.
**Ingredient cost per use:** honey, peanut, choc, cream $0.30 (like jam); banana, strawberry, tomato $0.30 (like cheese); ham $0.40 (like egg).

**New recipes (shop unlocks):**
| id | Name | Spreads | Tops | Price | Unlock |
|---|---|---|---|---|---|
| honeybutter | Honey butter toast | butter, honey | — | $6 | $18 |
| pbbanana | Peanut banana toast | peanut | banana | $7 | $22 |
| chocbanana | Choco banana toast | choc | banana | $7 | $24 |
| creamtomato | Cream cheese tomato | cream | tomato | $7 | $26 |
| chocberry | Choco berry toast | choc | strawberry | $7 | $26 |
| hamcheese | Ham & cheese toast | butter | ham, cheese | $8 | $28 |
| avotomato | Avo tomato toast | avocado | tomato | $8 | $32 |
| berrycream | Berries & cream toast | cream | strawberry | $8 | $34 |

**Riddles (three each; the plain wording follows the existing pattern):**
- honeybutter: "Butter first, then something the bees made." / "Golden on golden, sticky on top." / "Sweet and buttery, like a lazy Sunday."
- pbbanana: "Nutty spread and a monkey's favourite." / "Sticky, then sliced yellow coins." / "The lunchbox classic, on toast."
- chocbanana: "Chocolate and a yellow fruit, sliced." / "Dessert for breakfast, don't tell anyone." / "Brown, sweet, and a few yellow coins."
- creamtomato: "Something cool and white, then red circles." / "Soft cheese and a garden slice." / "Creamy with a juicy red top."
- chocberry: "Chocolate and little red hearts." / "Brown spread, red fruit, pure joy." / "It's like a valentine on bread."
- hamcheese: "Buttered, then pink and yellow on top." / "The sandwich, but open." / "Something from a pig and something from a cow."
- avotomato: "Smashed green and red rounds." / "Fancy café toast, the garden one." / "Green first, then the summer fruit people call a veggie."
- berrycream: "White and creamy with red slices." / "Like a cake, but toast." / "Soft cheese and sweet berries."

**Rules:**
- The shelf only shows containers for recipes on the menu (`stocked()` already exists), in at most two rows, 44 px+ targets, all on screen at 844×390 and 667×375 even with every recipe owned.
- Spreads go on in the order listed; a topping is placed with one tap when its bowl is picked (027 controls).
- Each recipe appears in the shop once the previous unlock tier is owned (keep the existing shop ordering by cost).

**Done when:**
- Unit tests: each new recipe grades Perfect when made exactly, and loses the tip for a missing topping or wrong spread; `stocked()` shows only owned ingredients.
- A live spec with every recipe owned asserts every container's centre is on screen at both sizes, and makes one new recipe with real touch.
- The fun simulator (023) report for days 8–20 is attached, before and after.
- `npm run qa` passes; release as in AGENTS.md.

**Proof:** screenshots of the full shelf at both sizes and of each new recipe served.

**Report back:** open a PR to `main`, reply on it with what changed, the commands you ran with results, and what you did not do.
