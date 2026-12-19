# Task 008: First-time hints instead of the long how-to screen

**Goal:** new players learn each step where it happens, from a one-line hint pointing at the object, instead of reading a wall of text before day 1.

**Start after:** 005 is merged (it owns `render.ts` and `style.css`).
Also after 010, which adds a "How to play" dialog to the start screen: keep that dialog as the full help, and replace nothing else on the start screen.

**Branch:** `codex/008-first-time-hints`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/game/hints.ts` and `src/game/hints.test.ts` (new): which hint to show, given game state and the set already seen
- `src/ui/hints.ts` (new): a DOM bubble with a pointer tail, anchored to a stage region
- `src/ui/screens.ts`, `src/ui/render.ts`, `src/ui/persist.ts`, `src/style.css`
- `tests/live/hints.spec.ts` (new)

**Files you must not touch:**
- Everything not listed above, notably `src/ui/views.ts`, `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- Hints exist for: first order (Huh?), bread into toaster, dial, lever, spread, topping, knife, send plate up, serve, bin. Each is one line of at most 8 words, with the key noun in a highlight colour.
- Each hint shows once, the first time that step is next, and disappears when the step is done; seen hints persist in the existing save.
- The start screen's long `.how` block is replaced by one line ("Tips show up as you play") plus a "Reset tips" button.
- Hints never cover the object they point at, and never pause time.
- `src/game/hints.test.ts` covers the order and the seen-set; `npx playwright test tests/live/hints.spec.ts --trace off` plays the first order and checks each hint appears once and is gone after its step.
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass (rerun a perf failure on its own).

**Proof:** hints.spec output, plus three 844×390 screenshots of hints in place.

**Out of scope:**
- Recipe introduction cards (later task), tutorial hand animations

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
