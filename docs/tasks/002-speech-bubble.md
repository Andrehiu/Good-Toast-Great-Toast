# Task 002: Keep the customer speech bubble inside the screen

**Goal:** long orders and riddles stay inside the bubble at 844×390, and every riddle starts with a capital letter.

**Branch:** `codex/002-speech-bubble`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/views.ts`
- `src/style.css`
- `src/ui/screens.ts`
- `tests/live/bubble.spec.ts` (new)

**Files you must not touch:**
- Everything else, notably `src/game/`, `src/art/`, `.github/`

**Done when:**
- `npx playwright test tests/live/bubble.spec.ts --trace off` passes; it checks the bubble's box stays inside the viewport for the longest order and the longest riddle
- `npm run typecheck` and `npm run build` pass
- A screenshot of the longest riddle at 844×390 is attached to the report

**Out of scope:**
- New dialogue or order logic

**Note:** both bugs were seen in the prototype and not yet checked in v1. If they are already fixed, report that with a screenshot and stop.

**Report back:** what changed, the commands you ran with results, and what you did not do.

**Update (2026-12-19):** narrowed to the test only, because tasks 004 and 005 now own `src/ui/views.ts` and `src/style.css`. Add `tests/live/bubble.spec.ts`; if it fails, report the failure and stop, and the fix becomes its own task.
