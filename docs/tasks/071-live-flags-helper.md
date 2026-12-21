# Task 071: Playwright helper to turn flags on

**Goal:** live specs can run any feature with its flag on without changing the shipped defaults.
**Folder:** `tests/live/` (helper `flags.ts`) only; one example spec `tests/live/features-on.spec.ts`. **Lane:** D (test only, auto-merge on green).
**Logic:** `openWithFlags(page, ['cat','photo'])` loads the game with `?flags=...` (already supported by `src/features/flags.ts`); `openWithAllFlags(page)`. Example spec: with all flags on, a bot day completes, no console errors, no layout overflow at 844×390, JS+CSS budget unaffected. If the flag override is missing for any feature, add it in the flags module only.
**Done when:** `npm run qa` green including the new spec; flags-off specs unchanged.
