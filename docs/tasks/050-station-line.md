# Task 050: Kitchen as a one-way station line (owner picked option A, 2026-12-21)

**Goal:** the one-screen kitchen reads like a real toast stall: stations in cooking order from left to right, so a new player can follow an order with their eyes without hunting.

**Reference:** option A on the owner's picture page (artifact "Kitchen flow: make it work like a real shop"). Real-shop idea: ticket, toast, spread, fill, pass; the ticket travels with the food and nothing makes you walk back.

**Lane:** C (HUD/UI; exclusive: runs alone in the UI once 045 is merged, because it touches src/ui/**)

**Start after:** 029 (PR #30) is merged, so the hatch with the order bubbles is already on the kitchen screen. Then UI lane, one at a time: after 045.

**Needs owner "ship":** yes. It changes how the game plays and feels.

**Branch:** `codex/050-station-line`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/**`, `src/style.css`, `index.html` (layout and station signs only)
- `src/art/build-sprites.mjs` and atlases for station signs or shelf strips only
- `tests/live/**` (bot and specs follow the new positions)

**Files you must not touch:**
- `src/game/**` (no rule, timer or number changes), `.github/`, `.claude/`, `prototypes/`

**Owner intent (you choose how it looks):**
- Reading order, left to right: **1 Orders** (the hatch with each customer's order bubble, as 029) then **2 Toast** (bread bin, toaster) → **3 Spread** (tubs, knife) → **4 Eggs and toppings** (egg carton, pans, cheese and other toppings) → **5 Hatch side** (cut, hand over). The bin sits at the far end, out of the way.
- Each station is one clearly separate zone with a short sign or label, so "where do I go next" is obvious. Plates sit on the bench in front of the stations and move along it.
- The order bubble stays visible while you work. Nothing is read in one place and cooked in another.
- Same actions as today: no new tools, timers, costs or rules.

**Done when:**
- At 844×390 and 667×375 no panning; every station is on screen, in the order above, with touch targets of 44 px or more.
- A bot day and a touch day play through unchanged (`npm run qa` passes; `npm run release` passes).
- `npm test`, `npm run typecheck`, `npm run build`, `node scripts/budget.mjs` pass.
- Each station has a stable test id, because later tasks attach upgrades and a hired cook to a station (see Next).

**Proof:** before and after screenshots at 844×390 with a two-customer queue, stations numbered in the PR comment.

**Out of scope:** upgrades, a second cook, seasons, new art style, sound, any number in `content.ts`.

**Next (not specced, wait for the owner):** 051 visible café upgrades on stations (4), 052 seasons (8), 053 hireable cook for one station (9). Wages, upgrade prices and cook skill are economy and balance, so they need owner OK first.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
