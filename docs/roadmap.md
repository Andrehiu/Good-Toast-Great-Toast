# Roadmap to v1 (owner approved 2026-12-20)

One Codex task at a time on shared files (src/ui, bot). Each milestone ends with an owner phone check. Dates are guesses: Codex picks up every 30 minutes and a task takes about 1 day including review and the release check.

## M1 Stable base (target 2026-12-23)
- 022: PR #17 becomes the base (touch controls, first-order hints, touch/feel/days tests).
- Gate: CI green and `npm run release` passes twice on main.
- Housekeeping: close issues #5 and #6 (done); update the AGENTS.md PR loop to the issue protocol.

## How Codex is used (two lanes, file-disjoint, so it never idles)
- Lane UI (src/ui, bot, live tests): 022 → 015 → 017 → 020 → 007 leftovers.
- Lane rules/art (new files, src/art, src/game only where Lane UI is not): 016 → 023 → 024.
- The next task in a lane is assigned as soon as the current PR is up for review, when its files do not overlap.
- One review comment per round with every fix; at most 2 rounds, then a Handoff.
- Atlas conflicts: whichever PR merges second re-runs `npm run atlas`.
- I run `npm run release` on a PR before recommending "ship".

## M2 Gameplay is fun (target 2026-12-27) — before more graphics
1. 023 fun simulator: idle %, peak load and grades for days 1–10 (Lane rules/art).
2. 015 one two-slot toaster, one doneness per order (Lane UI).
3. 017 patience shown on the customer, so the pressure is readable.
4. 024 tuning from the 023 report: arrivals, timers and ramp so idle stays under ~25% and peaks stay playable (number changes need owner OK).
5. Gameplay ideas the owner picks from the list below.
- Owner check: one full day on the phone; is it fun, where is it boring?

## M3 Clear and smooth (target 2027-01-03)
- 016 visible butter (already claimed), 020 smaller HUD and swipe, 018 recipe cards, 007 and 008 leftovers.
- Owner check: hand the phone to someone new with no explanation; note where they hesitate.

## M4 v1 gate (target 2027-01-08)
Release requirements from docs/plan.md, all on one candidate commit:
- First-time player test (from M3), physical phone pass (model, OS, browser recorded), 3 days on one save with reload, no freeze over 250 ms.
- Independent art review of every screen together.
- Owner says "ship" → v1 tag.

## After v1 (ideas, need owner OK on economy numbers)
Sweet toast menu, toastie press, every 5th day special, short story beats between days, sound polish.

## Gameplay ideas (owner picks; fun first)
Full scored list for days 8–30: `docs/gameplay-plan.md`.
G1. Toaster warms up: the second round toasts ~20% faster, like a real one; skill is adjusting the dial.
G2. Scrape a slightly burnt toast with the knife to rescue it for a smaller tip.
G3. Toast ahead in a quiet moment, but it goes cold after ~20 s and cold toast tips less.
G4. During rush hour a second customer queues, so you plan two orders around one toaster.
G5. Streak: 3 Perfects in a row adds a small tip bonus (economy number, owner OK).
G6. From day 6, a customer sometimes changes the order mid-way ("actually, jam instead").
G7. Varied daily goals: no burnt toast today, serve 2 cheesy, all orders under 60 s.
G8. Regulars ask "the usual?" after 3 visits; remembering it pays a bonus.

## Kept for later (graphics and polish, after gameplay)
Crumbs on cut and pop · pop hop with a doneness-matched ding · steam off toast and pan · window light across the day · haptics on dial and lever · end-of-day photo of the best plate.

## Not doing before v1
- Toaster dial close-up modal (Codex advised against).
- New ingredients or economy changes.

## Decisions
- 2026-12-21: three parallel Codex lanes (screens, audio, HUD/hints) instead of one UI lane, because the queue was 13 tasks long and file areas barely overlap. Agent decision; revert to serial if conflicts bite.
