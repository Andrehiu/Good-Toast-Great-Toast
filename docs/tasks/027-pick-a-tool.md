# Task 027: Pick a tool, then work one toast (owner-approved controls)

**Goal:** spreads, toppings and the knife never touch the wrong toast. Tap a tool to pick it, and a stroke that starts on a toast works that toast only.

**Reference:** `prototypes/one-screen-kitchen.html` (owner played it on a phone 2026-12-20: "feels better"). Read its `pointerdown`, `paintAt` and `cutWith`; copy the behaviour, not the code.

**Start after:** PR #17 (022/025) is merged, because both change `src/ui/input.ts`.

**Branch:** `codex/027-pick-a-tool`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/input.ts`, `src/ui/views.ts`, `src/ui/hints.ts`, `src/ui/hints.css`, `src/style.css`
- `src/ui/gestures.ts`, `src/ui/gestures.test.ts`
- `tests/live/bot.ts`, `tests/live/driver.ts` (the bot must use the new controls), `tests/live/tools.spec.ts` (new)

**Files you must not touch:**
- `src/game/**`, `src/art/**`, `.github/`, `.claude/`, `prototypes/`, `package.json`

**Rules:**
- Tap a tub (butter, jam, avocado, cheese) or the knife to pick it: it lifts about 8 px with a white ring, and a one-line hint shows ("Jam picked · rub a toast · tap it again to put it down").
- Tap the picked tool again, or an empty spot, to put it down. Picking another tool swaps.
- With a tool picked, a touch that **starts on a toast** works that toast for the whole stroke, even if the finger slides over another toast. A stroke that starts anywhere else does nothing.
- The tool acts exactly under the finger (no lift offset for tools); carried food keeps its lift above the thumb.
- Spread: forgiving, so painting continues up to 30 px past the toast edge, still only on the locked toast. Brush about 34 px at 844×390.
- Knife: the cut fires during the stroke once it has crossed about 55% of the toast (half: within 25° of vertical or horizontal; otherwise triangles); show a short trail and a "cut!" pop; the knife puts itself down after a cut.
- Toppings (cheese and the like): with the tub picked, a tap on a toast places it.
- Plates: with no tool picked, drag a plate from anywhere on it; with a tool picked, drag it by its rim.
- The touch must not be claimed by the browser or the host app (`touch-action: none` plus non-passive `touchmove` `preventDefault` inside the play area), but buttons still get taps.

**Done when:**
- `tests/live/tools.spec.ts`, with real touch at 844×390: a jam rub that starts on the left toast and runs across the right toast jams only the left one; a knife swipe on the right toast cuts only the right one; a stroke started on the counter changes nothing; the tool puts itself down after a cut.
- Unit tests in `gestures.test.ts` cover the cut-angle and 55% rules.
- `npm run qa` passes; `npm run release`: write "not run reliably here" if your machine times out, and the reviewer runs it.

**Proof:** a 844×390 screenshot of the two-toast jam test, and the spec output.

**Out of scope:** layout, number of toasters or plates, timings (task 028).

**Report back:** open a PR to `main`, reply on it with what changed, the commands you ran with results, and what you did not do.
