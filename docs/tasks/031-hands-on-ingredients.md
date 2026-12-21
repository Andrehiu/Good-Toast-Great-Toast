# Task 031: Hands-on ingredients, one new one per level (owner direction)

**Goal:** more ingredients, each with its own short, satisfying gesture, introduced one at a time across levels. No new rules beyond the gesture.

**Owner direction (2026-12-20):** no complicated mechanics, just more ingredients; make them a bit more interactive; don't introduce them all at once, spread them over levels.

**Start after:** 028 (one-screen kitchen) and 030 (art) are merged. Uses the pick-a-tool controls from 027.

**Branch:** `codex/031-hands-on-ingredients`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/game/types.ts`, `src/game/plate.ts`, `src/game/grade.ts`, `src/game/kitchen.ts`, `src/game/ramp.ts`, `src/game/shop.ts` and their tests
- `src/game/content.ts`: new entries only, with the values below
- `src/ui/views.ts`, `src/ui/render.ts` (spread colours only), `src/ui/input.ts`, `src/ui/stage.ts`, `src/ui/hints.ts`, `src/ui/gestures.ts` and tests
- `tests/live/**`

**Files you must not touch:** existing prices, costs, rewards; `.github/`, `.claude/`, `prototypes/`, `src/art/` (art comes from 030)

**The four gestures (each one action, forgiving):**
| Ingredient | Pick | Gesture on the toast | Done when |
|---|---|---|---|
| Honey (new spread) | Tap the jar | Hold and drag: honey flows under the finger while held | 70% covered. Holding still over one spot for 2 s+ makes a drip off the crust (cosmetic, plus the existing "patchy" rule for low cover only) |
| Banana (new topping) | Knife picked, swipe across the banana on its board | Each swipe cuts one coin (up to 6). Then tap the board to pick the coins and tap the toast to place them all | 4+ coins on the toast |
| Cheese (existing topping, now grated) | Tap the grater | Rub up and down over the toast; shreds fall under the finger | Half density or more (light density counts as "missing on top") |
| Avocado (existing spread, now smashed) | Tap the avocado | First tap drops two halves; 4 more taps smash chunky → smooth | Smooth |

**When each arrives (one new thing per level, never two in a day):**
- Day 8 (new ramp row): **Honey**: "Honey butter toast" (butter, then honey), price $6, added to the menu free that day.
- Day 9 (new ramp row): **Banana**: "Banana honey toast" (honey, banana), price $7, added free that day.
- **Cheese grating** arrives with the first cheese recipe the player buys (Cheesy, $15), and **avocado smashing** with Avo egg ($30). Each shows its first-time hint on the first order that needs it.
- The shop offers at most one new recipe per day, so two new gestures never land on the same day.
- Ingredient cost per use: honey $0.30, banana $0.30 (like jam and cheese).

**Riddles:**
- Honey butter: "Butter first, then something the bees made." / "Golden on golden, sticky on top." / "Sweet and buttery, like a lazy Sunday."
- Banana honey: "Sticky gold and yellow coins." / "The bees and the monkeys teamed up." / "Honey, then a sliced yellow fruit."

**Done when:**
- Unit tests: each gesture's "done" rule; Honey butter and Banana honey grade Perfect when made exactly; the ramp adds honey on day 8 and banana on day 9 and nothing else; the shop never offers two new recipes on one day.
- A live spec with real touch at 844×390 makes each of the four with its gesture.
- The bot can still play days 1–10 (`ramp.spec.ts` extended to day 10).
- `npm run qa` passes; release as in AGENTS.md.

**Proof:** a short screenshot sequence of each gesture, and the ramp spec output.

**Later, not in this task:** egg crack on the pan rim, tomato sliced on the banana board, chocolate zigzag, pepper grinder.

**Report back:** open a PR to `main`, reply on it with what changed, the commands you ran with results, and what you did not do.

## Handoff

- Stacked on the 029/034 customer-hatch draft and the already-merged 030 art. This is a partial draft. Avocado taps and cheese grating are wired to touch, art frames, scoring and the bot. Existing game-rule fixtures retain their old plain topping/spread API. The banana swipe-count helper is tested but not wired.
- Next: wire honey and banana gestures, add the day 8/9 recipes and ramp coverage, limit new recipe offers, and extend the real-touch and ramp runs. Day 1–7 balance and all existing prices stay unchanged.
- Scope to resolve: adding Honey to the typed recipe book needs the palette in src/ui/render.ts; enforcing a single purchase across reloads needs save repair in src/game/save.ts. Both are outside this task’s existing allowlist. Keep this draft open; do not merge or deploy.
