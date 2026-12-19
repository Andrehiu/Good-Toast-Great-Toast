# Task 015: One two-slot toaster (owner decision C)

**Goal:** the kitchen has one realistic toaster with two slots, one dial and one lever, instead of two toasters that each take one slice.

**Start after:** 011 (sprite polish, owns `src/art/build-sprites.mjs` and the atlases) and 014 (owns `tests/live/bot.ts`) are merged.

**Branch:** `codex/015-one-toaster`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/game/orders.ts` (one doneness per order) and its tests,
- `src/game/toaster.ts`, `src/game/toaster.test.ts`, `src/game/kitchen.ts`, `src/game/day.ts`, `src/game/day.test.ts`, `src/game/types.ts`
- `src/game/content.ts`: only `TOASTER_COUNT` and toaster wiring; no prices, costs, timings or rewards
- `src/ui/views.ts`, `src/ui/input.ts`
- `src/art/build-sprites.mjs` and the regenerated atlases (`npm run atlas`), toaster sprites only
- `tests/live/bot.ts`, `tests/live/kitchen.spec.ts`, `tests/live/toaster.spec.ts` (new)

**Files you must not touch:**
- Everything else, notably `.github/`, `.claude/`, `prototypes/`, any economy number in `content.ts`

**Rules (owner chose realism):**
- One toaster body with two slots side by side, one dial, one lever; the art's two slots match the two slices it can hold.
- Load 0, 1 or 2 slices. The lever sends both down; both toast to the one dial setting and pop together.
- While toasting, neither slot can be loaded or the dial changed (like a real toaster).
- Each popped slice is picked up separately.
- Every toast in one order asks for the same doneness, so one toaster round serves a whole order (owner decision); riddles and plain wording follow.

**Done when:**
- Unit tests cover: every generated order uses one doneness across its toasts; load two, toast two at one doneness, pop together, refuse a load while toasting, pick up one then the other.
- Hit areas for both slots, dial and lever are at least 44 CSS px at 844×390.
- `tests/live/toaster.spec.ts` toasts two slices at once with real touch and checks both reach the dial's doneness.
- Balance check: run the bot's 3-minute day 3 times before and after; report served count, tips and burnt count. No economy number changes. If throughput drops more than 15%, report numbers and options to the owner instead of retuning.
- `npm test`, `npm run typecheck`, `npm run build`, budget and `npm run qa` pass (perf against its CI budget).

**Proof:** test output, the before/after balance table, and an 844×390 kitchen screenshot with two slices in the toaster.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
