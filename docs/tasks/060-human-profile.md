# Task T1 (060): Play tests like a human

**Goal:** touch tests and bot days move like a person (pauses, thumb scatter, bowed drags, overshoot, off-target releases), so "tests pass" means "a real thumb can do it". Owner standard, 2026-12-21.

**Reference:** `docs/reference/human-profile.reference.cjs` and `human-order-run.reference.cjs` (profiles, numbers in TESTING.md). Port, don't paste: TypeScript, fits `tests/live/driver.ts`.

**Branch:** `codex/060-human-profile`, from latest `main`.

**Files you may touch:** `tests/live/driver.ts`, `tests/live/bot.ts`, `tests/live/touch.spec.ts`, `tests/live/feel.spec.ts`, a new `tests/live/human.ts`, `tests/live/human-order.spec.ts` (new), `package.json` (test scripts only).
**Must not touch:** `src/**`, `.github/`, `content.ts`.

**Done when:**
- A seeded `Human` input model with `beginner` and `practised` profiles; every gesture logged (intended vs real point).
- New spec plays one butter-toast order with the cut using `beginner`, 20 seeds, and reports first-try hit rate per target and wasted gestures per order. It may fail on the knife swipe (F1 fixes that); report, do not hide it.
- `touch.spec` and the release bot days use `practised`; if a bot day then runs more than 1.5x slower, keep the old input for the bot days and say so with numbers.
- `npm run qa` passes (paste it); `npm run release` runtime reported before and after.
