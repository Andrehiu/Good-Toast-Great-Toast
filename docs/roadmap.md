# Roadmap to v1 (owner approved 2026-12-20)

One Codex task at a time on shared files (src/ui, bot). Each milestone ends with an owner phone check. Dates are guesses: Codex picks up every 30 minutes and a task takes about 1 day including review and the release check.

## M1 Stable base (target 2026-12-23)
- 022: PR #17 becomes the base (touch controls, first-order hints, touch/feel/days tests).
- Gate: CI green and `npm run release` passes twice on main.
- Housekeeping: close issues #5 and #6 (done); update the AGENTS.md PR loop to the issue protocol.

## M2 Kitchen feels real (target 2026-12-30)
Order matters because they share files:
1. 016 visible butter (#15) — can run beside 022, art only.
2. 020 smaller HUD, smooth swipe between rooms (#16).
3. 015 one two-slot toaster, one doneness per order (reports to owner if throughput drops >15%).
4. 007 leftovers after 022: toaster progress ring and ready light, egg big enough to see under a finger, snaps.
- Owner check: one full day on the phone; note anything that feels fake or fiddly.

## M3 Customers read clearly (target 2027-01-06)
- 017 patience shown on the customer; remove the happy pill.
- 018 recipe card when a recipe unlocks.
- 008 leftovers after 022 (only hints the base does not cover).
- Owner check: hand the phone to someone new with no explanation; note where they hesitate.

## M4 v1 gate (target 2027-01-10)
Release requirements from docs/plan.md, all on one candidate commit:
- First-time player test (from M3), physical phone pass (model, OS, browser recorded), 3 days on one save with reload, no freeze over 250 ms.
- Independent art review of every screen together.
- Owner says "ship" → v1 tag.

## After v1 (ideas, need owner OK on economy numbers)
Sweet toast menu, toastie press, every 5th day special, short story beats between days, sound polish.

## Ideas queue (orchestrator adds as it plays and reviews; owner picks what gets specced)
1. Crumbs when the knife cuts and when toast pops; a few particles, no gameplay change.
2. Toast pops up with a little hop and a ding that matches the doneness (lighter ding for light toast).
3. Butter melts over 2 s on hot toast (glossy, spreads easier); stays as pats on cold bread.
4. Steam off fresh toast and the egg pan for the first few seconds.
5. Customer reacts while waiting: glances at the kitchen, taps the counter as patience drops.
6. A short "taste" moment on serve: customer bites, one-word reaction above the head.
7. Regulars remember their usual and say "the usual?" after 3 visits.
8. Morning, noon and evening light through the café window across the 3-minute day.
9. Haptic tick on the dial and a buzz on the lever (where the phone supports it).
10. End-of-day photo of the best plate served, saved to the reviews page.

## Not doing before v1
- Toaster dial close-up modal (Codex advised against).
- New ingredients or economy changes.
