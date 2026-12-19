# Task 017: Patience shown on the customer, not as a HUD number

**Goal:** the player reads how patient a customer is by glancing at them (a small bar or ring beside their face that drains and changes mood), so the HUD can drop the "☺ 73%" pill.

**Start after:** 005 (HUD and swipe) is merged.

**Branch:** `codex/017-patience-bar`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/views.ts` (counter customer only), `src/ui/render.ts`, `src/ui/scene.ts`, `src/style.css`
- `tests/live/patience.spec.ts` (new)

**Files you must not touch:**
- Everything else, notably `src/game/` (patience rules unchanged), `src/game/content.ts`, `.github/`

**Done when:**
- A bar or ring next to the customer drains from full to empty with `patience(day)`, only once patience has started (after the first reply), and is hidden otherwise.
- It changes at the same thresholds the HUD uses today (above 50%, above 20%, below) with a shape or icon change, not colour alone.
- The `#happy` pill is removed from the HUD; nothing else in the HUD changes.
- Works with reduced motion (no pulsing; plain fill).
- `tests/live/patience.spec.ts` checks the bar is hidden before the reply, shrinks over time, and that `#happy` no longer exists.
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass.

**Proof:** spec output and 844×390 screenshots at about 90%, 40% and 10% patience.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
