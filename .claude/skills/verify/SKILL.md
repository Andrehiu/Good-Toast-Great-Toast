---
name: verify
description: Run Good Toast, Great Toast in Chromium at phone landscape size (844x390), play it with a bot that uses real touch gestures at a 250 ms reaction time, and save screenshots as proof. Use after any change to src/ui, src/game or index.html, and before saying a screen is done.
---

# Verify the game

The game is a web app (Vite). The bot drives it through Chromium's real touch input (`Input.dispatchTouchEvent`), the way a thumb would. It never calls game functions to act; it only reads `window.__gtgt` to know where things are and what the score is.

## Launch
`npm run build` (the live tests serve `dist/` with `vite preview` on port 4173; Playwright starts and stops it). Ready means `#app[data-ready="true"]`.

## Doctor
`npm run build && npx playwright test tests/live/verify.spec.ts --trace off`. It must pass before anything longer. It fails when `#app` is missing from `index.html`, or the page throws.

## Drive
- `tests/live/driver.ts`: `Driver.open(page, { reactionMs: 250 })`, then `tap`, `swipe`, `dragOnto(fromSelector, toSelector)`, `shot(name)`. Every action waits the reaction time first.
- `tests/live/bot.ts`: plays whole orders (reply, toast, spread, egg, topping, cut, send up, serve) with those gestures.
- Specs: `tests/live/play.spec.ts` (quick day, in `npm run qa`), `tests/live/day.spec.ts` (a full 3-minute day), `tests/live/shop.spec.ts` (days with shopping). Run one: `npx playwright test tests/live/day.spec.ts --trace off`. The full day takes about 3.5 minutes of real time. Use `run_in_background`.
- Screen size is set in `playwright.config.ts` (844x390, touch). For a second size pass `--project` or set `viewport` in a spec.

## Evidence
Screenshots land in `tests/live/out/` (gitignored). Look at them: the proof is what the screen shows. Bot numbers (served, perfect, profit) print to the test output. Pass means: no page errors, orders completed with gestures only, numbers inside the plan's ranges.

## Cleanup
Playwright closes the browser and the preview server. Nothing else runs. Do not delete `tests/live/out/`.

## Features
See `features/README.md`.
