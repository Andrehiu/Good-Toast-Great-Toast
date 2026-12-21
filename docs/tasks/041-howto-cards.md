# Task: How to play: 4 picture cards, title not clipped, Reset tips moved

**Goal:** How to play: 4 picture cards, title not clipped, Reset tips moved. Priority type: bug: title cut off; wrong-tap risk.

**Branch:** `codex/041-howto-cards`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/screens.ts`
- `index.html`
- `src/art/*.css (modal styles)`

**Files you must not touch:**
- Everything not listed above, notably `src/game/content.ts`, `.github/`, `.claude/`, `prototypes/`

**Done when:**
- `npm test`, `npm run typecheck`, `npm run build` and `npm run qa` pass; `npm run release` passes (touches `src/`)
- Title fully visible at 844×390
- Content is 4 swipeable or stacked cards (order, toast, top, serve), one icon/sprite and one line each, max 12 words per card
- 'Reset tips' leaves the how-to modal (put it behind a small 'Settings' or long-press) and asks to confirm

**Proof:** 844×390 screenshots of each card and of the reset confirm.

**Out of scope:**
- New art; changing hint logic.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.

Source: playtest list https://claude.ai/artifact/XfMR4cTgdKkKA2aZFsvjFb (owner approved all 7 on 2026-12-21).
