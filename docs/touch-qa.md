# Touch release checks

Use the production build and record the commit, browser version, device, refresh rate and rendering backend. Run one browser worker at a time. Keep the phone and the software renderer results separate.

## Repeatable checks

1. Install from the lockfile and install the Playwright Chromium version for the checkout. Run `npm run qa` and `npm run release`. Run remaining suites separately to collect evidence even if one fails.
2. `npm run qa` runs type checks, unit tests, build, budget, smoke, touch verification, offline, kitchen geometry, bubble layout and privacy checks. The separate `npm run release` runs quick, full, multi-plate, cheese, shop and week playthroughs and throttled performance. If the full live group fails, run `npx playwright test tests/live/perf.spec.ts --trace off` separately. Rerun a failed performance test alone. Retain both results. The CI budget applies on CI only.
3. After a build, `npm run live:touch` checks two landscape sizes, a curved off-centre drop, a second finger, cancellation, rotation, recovery from an intentional miss, lifting above the thumb, heat state and hints. Check the logged pointer durations and down-to-next-animation-frame times. These measure input scheduling in Chromium. They cannot measure when pixels reach the screen.
4. `npm run live:days` plays three quick days on one save with the live clock. It requires at least one completed order per day, buys a recipe, and checks bank, purchases and progress again after reload. The multi-order fixture separately forces a long three-toast order and checks every delivery before touching the next plate. The shared bot can retry a missed tray drag. The three-day check counts delivery attempts separately and fails on a retry.
5. Inspect the PNGs in `tests/live/out` from this run. Check timestamps before using an old image. Reproduce failures with a single spec and Playwright tracing enabled. Keep tracing off for timing measurements.

## Phone and first-player sign-off

- Use a cold start on a physical phone. Hand it to a new player without coaching. Record first-order completion, time to first serve, hesitation and requests for help. Check if the player understands the next available action while toast heats.
- Play ten orders including a multi-plate order. Record each intended drop, first-attempt result, unexpected action and retry. Separate recipe mistakes from control misses. Try either thumb, slight overshoot, fast and slow cuts, panning with a selected tool and holding near the edge.
- Interrupt a spread, rotate during a drag, background the app and return. Confirm no lost item or charge, no accidental binning, and no patience loss while blocked. Repeat with sound off and reduced motion. Check actual audio cues separately.
- Capture the first plate and a full day on the device. Flag any visible hitch, gaps of 250 ms or more, and p95 frame gaps at or above 20 ms. Inspect the HUD, long dialogue, selected-tool text, recipe book, reviews, results and shop at the smallest supported size. Confirm controls remain reachable.
- Record build, device, OS, browser, completion, first-attempt counts, missed actions, timing, screenshots and unresolved concerns in the PR. Leave unobserved requirements open. Only the owner approves release.

## Record a real thumb

1. On the phone, open the game with `#qa` at the end of the address, or `?qa`, and play one day.
2. On the results, tap Share or Copy. The recording holds finger positions, what each touch did, delays, the kitchen's state, the screen size and the browser's name. It stays in memory until then and sends nothing.
3. Put the text in `tests/touch/recordings/` (never committed) and run `npm run touch:score`.

It prints two tables, one row per move with the most first tries lost on top: the day as played, and the same finger paths through today's code. Only the first table's delays and frame gaps come from the phone. The replay starts each touch from the kitchen as it was, uses the real input code, hit areas and rules, and lists every touch whose outcome changed. It cannot replay buttons on the page or fingers the game ignored. `tests/live/replay.spec.ts` checks the recorder itself in Chromium. Nothing here runs Safari except the phone.

## Read timing on the phone

Append `?qa` to the game URL or open the HTML with `#qa`. Play a day and screenshot the line below the results title. It reports gaps between game callbacks, including long stalls that the simulation clock caps. Paused frames are excluded. It resets each day, stays in memory and sends nothing. These numbers complement the throttled Playwright check. A touch-to-display measurement still requires filming the screen and finger together.
