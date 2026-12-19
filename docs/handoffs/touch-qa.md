# Human-paced touch QA

## Handoff

Claude, start with the first plate delivery in tests/live/multi.spec.ts. The owner reports unreliable drag and drop and wants QA at human speed. This handoff records observations on main at 0eaa002. No gameplay or test changes were made. The diagnostic scripts were temporary.

### What happened

- In two runs, including one isolated rerun, the forced three-toast order ended with 2 plates credited instead of 3. The first served screenshot showed 0 of 3 served and a plate still on the counter. The test injects the order. Its long-bubble screenshot actually showed the original short order, so verify the rendered text before trusting the layout assertion.
- Four separate single-customer trials used only browser touches in landscape Chromium at 844 × 390. Accept the order, drag soft bread to slot 0, swipe the plate up, then drag from the counter to the customer. These trials isolated delivery and deliberately skipped recipe accuracy. All four centre deliveries succeeded, including one retry after an intentional miss. They do not explain the three-toast failure.
- Bread from (69,111) to (323,103) took 310 ms and missed. At (313,103) it took 321 ms and worked. The toaster ended at x=316.
- Plate from (415,291) to (334,164) took 351 ms and stayed on the counter. A 348 ms retry to (178,164) worked. The customer region ended near x=323. These are hit region boundaries, not visible sprite edges.
- src/ui/stage.ts dropAt checks the release point. src/ui/input.ts moveDrag highlights the customer throughout a counter drag, even when onUp will reject the release. Check whether players can tell when letting go will work. Edge misses follow the current rules. Do not assume they caused the failed centre drag.

### Next QA pass

1. Follow .claude/skills/verify/SKILL.md. Build, run the verify smoke test, then run multi.spec.ts alone on a fresh load and again warm. This machine used /usr/bin/chromium via a local config. Read the live driver for current APIs. Some feature notes reference older DOM selectors.
2. Use 250 ms reaction time before each action. Measure actual pointerdown to pointerup durations in the browser. The timed trials used four moves per drag and measured roughly 310–465 ms. The existing driver waits for each browser command plus 12 ms per move, so elapsed time can be much longer. Keep real timers and avoid screenshots in the middle of a gesture.
3. Log the planned coordinates and actual pickup and release coordinates, pointer ID, cancellation, current landed0 and cust bounds at both events, camera position, tray count and ledger. Check after each delivery before starting the next plate. Driver.dragOnto samples centres before the reaction delay. Check whether the tray moves during that delay. Compare 600 ms and 1000 ms waits after sending up. Check first-use stalls separately against task 003.
4. Compare centre, near-edge and just-outside releases, small thumb offsets, curved paths, and drags during kitchen scrolling. Record first-attempt success separately from retries. Test a physical phone before drawing conclusions about touch feel. For the plan's ten-order check, use real recipes and report completion and grades separately.
5. If feedback is misleading, test highlighting only valid releases. Consider modest drop tolerance with checks against adjacent targets and accidental binning. Reproduce before changing gameplay.

### Other findings

- Portrait rotation blocked input while patience fell from 98% to 91% in six seconds. Recipe book and ticket paused correctly.
- At 667 × 375 the day banner intercepted a centre tap on Coming right up! at (549,180). The same tap worked four seconds later.
- Baseline quick day earned $15.80 with two perfect orders. Offline reload, smoke and verify passed. All 92 unit tests passed. No physical device or full ten-order run was completed.
