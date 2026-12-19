# Task 005: Smaller HUD and swipe between counter and kitchen

**Goal:** the clock and satisfaction pills take less room, and the player moves between counter and kitchen with a smooth swipe instead of the arrow buttons.

**Branch:** `codex/005-hud-swipe`, from the latest `main`; push only this branch

**Start after:** 010 is merged (it changes `style.css`, `input.ts`, `main.ts` and the world scale). Branch from main after that.

**Files you may touch:**
- `src/ui/scene.ts`
- `src/style.css`
- `src/ui/render.ts`
- `src/ui/input.ts`
- `src/main.ts`
- `tests/live/bot.ts`
- `tests/live/swipe.spec.ts` (new)

**Files you must not touch:**
- Everything not listed above, notably `src/ui/views.ts` (task 004 owns it), `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- `#hud` is at most 9vh tall (now 13vh), and the clock and satisfaction pills use smaller text, still at least 12 px at 844×390.
- The `#toKitchen` and `#toCounter` arrow buttons are gone from `scene.ts`, `render.ts`, `main.ts` and `style.css`.
- A horizontal swipe on empty floor scrolls the room and, on release, glides with easing to the nearest view (counter or kitchen) in 200-350 ms; existing drags, knife swipes and edge-scroll while dragging still work.
- `tests/live/bot.ts` swipes instead of tapping the arrows, and the bot still finishes a 1-minute day.
- `npx playwright test tests/live/swipe.spec.ts --trace off` passes: it swipes left and right, checks the view lands on kitchen then counter, and checks no `#toKitchen` exists.
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass (rerun a perf failure on its own).

**Proof:** the swipe.spec output, plus an 844×390 screenshot of the counter showing the smaller HUD.

**Out of scope:**
- Kitchen layout and labels (task 004)
- Changing what the HUD shows

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
