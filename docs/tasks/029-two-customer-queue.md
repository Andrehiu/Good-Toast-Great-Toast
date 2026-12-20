# Task 029: Customers queue two at a time (owner approved 2026-12-20)

**Goal:** while the toaster runs, the player can take the next order and load the second slot, so the wait fills with planning instead of nothing.

**Reference:** `prototypes/one-screen-kitchen.html` (customers at a hatch, two spots, patience bar on each).

**Start after:** 028 is merged.

**Branch:** `codex/029-two-customer-queue`, from the latest `main`; push only this branch

**Files you may touch:** `src/game/day.ts`, `src/game/kitchen.ts`, `src/game/types.ts`, `src/game/orders.ts` and their tests; `src/ui/**`, `src/main.ts`, `index.html`, `src/style.css`; `src/art/build-sprites.mjs` and atlases for the hatch only; `tests/live/**`

**Files you must not touch:** `.github/`, `.claude/`, `prototypes/`, any number in `src/game/content.ts`

**Customers at the hatch, one screen (owner decision 2026-12-20):**
- The whole game is one screen, like the prototype: a hatch strip along the top of the kitchen with two customer spots; the kitchen below.
- Remove the counter screen and the counter/kitchen room swipe; the serving tray goes too, because plates are served straight from the kitchen.
- Each customer at the hatch has their own order bubble, "Coming right up!" / "Huh?" replies and patience bar, sized to read at 844×390 and 667×375 without covering the kitchen.
- Serve by dragging a plate up onto the customer who ordered it; a plate dropped on the other customer is graded against that customer's order, as now.
- The kitchen from 028 must still fit with no panning under the hatch; shrink the hatch before the kitchen.

**Rules:**
- Up to two customers wait at once; a second one only arrives after day 2 (day 1 stays one at a time while the player learns).
- Each customer shows their own order bubble, reply chips and patience bar; a plate is served by dragging it onto the customer who ordered it.
- Patience drains for each waiting customer; nobody fails the day (chill tone), a customer who runs out leaves without paying.
- Arrival pacing reuses the existing ramp; changing the ramp numbers is task 024 with owner OK.

**Done when:**
- Unit tests: two customers can be waiting; serving one leaves the other's order and patience unchanged; day 1 never has two.
- A live spec serves two waiting customers in the opposite order they arrived, with real touch.
- `npm run qa` passes; release as in AGENTS.md.

**Proof:** a screenshot with two customers waiting, and the spec output.

**Report back:** open a PR to `main`, reply on it with what changed, the commands you ran with results, and what you did not do.
