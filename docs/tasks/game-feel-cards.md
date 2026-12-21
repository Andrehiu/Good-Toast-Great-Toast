# Game-feel fix cards F1-F5 (from the game-feel audit, 2026-12-21)

Source: /mnt/project-files/game-feel/proposals.md section B, audit page https://claude.ai/artifact/Vs2RiegBQDGDQ7y8x8fPbJ. All are bug fixes or polish: auto-ship on green tests and fast CI. You own the look; these give intent, evidence and done-when.

**F1 Knife swipe start zone (bug, Lane C, input.ts).** With the knife selected, a swipe may start anywhere inside the plate slot (168x91), not only on the toast (82x64), and never picks up the plate. Evidence: start 3 px outside the toast = plate grabbed, no cut, no message; all 6 retries in 6 human-profile orders were this. Done when: human-profile cut succeeds first try >= 95% over 20 runs; unit test in gestures.test.ts; touch.spec still 10/10.

**F2 Silent moments (polish, Lane B, fold into S2).** Add sound or bump to: pick or drop a tool, toast to plate, egg to plate, move a plate, bin, refused drop (soft "nope" plus shake of the item and a short reason). Evidence: 14 of 20 actions have sound. Done when 20 of 20; budget stays under 300 KB; new files in LICENSES.md.

**F3 Text pile-up (polish, Lane C, extends 044).** Hint pills and float text never sit on controls or labels; one hint at a time; float text gets an outline and 4.5:1 contrast; toaster words and shelf labels >= 10 px. Evidence: overlap on toaster words and shelf in screenshots at 844x390. Done when screenshots of day 1 and day 7 show no overlap.

**F4 Spread brush speed (polish, Lane A or C, views.ts).** Evidence: spreading at 4x CPU throttle p95 33 ms, 39 of 311 frames over 33 ms; every other action 16.8 ms. Done when spreading p95 <= 20 ms at 4x throttle (software GL: report numbers, rerun alone).

**F5 Tap halo (polish, Lane C, stage.ts hit).** 8 px invisible halo around tap targets (dial, lever, tubs, knife); not around drop zones (they already have 12 px). Evidence: tap 4 px outside the dial is ignored. Done when tap 8 px outside registers and 8 px away from a neighbour target does not steal it.

