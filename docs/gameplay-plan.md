# Gameplay plan: days 8–30 (orchestrator draft, 2026-12-20)

**Owner decision (2026-12-20): too complicated. Do more ingredients instead, each with its own short gesture, one new one per level (tasks 030, 031). The mechanics below are parked.**

Fun first, graphics later (owner). Every feature below must add a **decision** around the toaster, not just more taps, and must be realistic. The fun simulator (023) checks each one: idle time should stay under ~25%, and the busiest 5 s should stay playable.

## Where the game stands
- In flight: 027 pick-a-tool controls, 028 one-screen kitchen with faster toast, 029 two-customer queue, 023 fun simulator, then 024 tuning.
- Content today: 6 recipes (butter, jam, sunny egg, cheesy, egg & cheese, avo egg), 4 upgrades, 6 regulars with traits, a rush or critic day every 5th day.
- Gap (flows.md): nothing new after about day 6. The shop is bought out by day 6, and the only planning is one toaster round per order.

## Candidates, scored
| # | Feature | Decision it adds | Realism | Size |
|---|---|---|---|---|
| F1 | **Bread types**: white, brown, sourdough; the customer names the bread; denser bread toasts slower at the same dial | Which bread goes in which round; two different breads can't share a round at the same dial | High | M |
| F2 | **Toast cools**: popped toast is warm for ~15 s; butter melts only on warm toast; cold toast tips less | Butter now or plate the egg first; don't toast too early | High | S |
| F3 | **Toaster warms up**: back-to-back rounds toast ~20% faster | Turn the dial down a notch on the second round, or rest it | High | S |
| F4 | **Regular's usual**: after 3 visits a regular asks "the usual?"; you remember it, no bubble | Memory reward; faster service for fans | Med | S |
| F5 | **Daily goals with variety**: no burnt toast; 3 cheesy; every order under 60 s; a full tray | Each day has a shape; replay value | Med | S |
| F6 | **Takeaway orders**: wrap in a paper bag (one drag); no plate needed; patience longer, tip smaller | Free a plate during a rush at a tip cost | High | S |
| F7 | **Toastie press**: new station; closed sandwich, ~10 s, cheese melts inside; flip halfway for a perfect press | A second timer to juggle with the toaster | High | L |
| F8 | **Kettle and tea**: a tea pot as an add-on to any order; steep 3–5 s strong or weak | A third, short timer that fits into toaster waits | High | M |
| F9 | **Sweet menu**: honey, cinnamon sugar, banana slices; honey after butter, sugar before it melts | Order of operations inside one toast | High | M |
| F10 | **Bread runs out**: the bin holds 12 slices; restock from the pantry costs a few seconds and coins | Plan restocks in quiet moments | High | S |

## Recommended order (owner picks)
1. **F2 Toast cools** and **F3 Toaster warms up** together as one task: both small, both make the one toaster a richer machine, and both pair with the two-customer queue.
2. **F1 Bread types**: deepest addition to the core; unlocks from day 8 and gives the shop new things to buy.
3. **F5 Varied goals** and **F4 the usual**: cheap replay value across days 8–20.
4. **F8 Kettle and tea**, then **F7 Toastie press**: the second and third stations for days 15–30. Tea first, because it is a short timer that fits the gaps.
5. Later: F6 takeaway (rush days), F9 sweet menu, F10 bread restock.

## Rules for every feature spec
- Introduced one day at a time with a first-time hint (the ramp's "one new thing a day").
- New numbers live in `content.ts` and need owner OK.
- The sim report before and after goes in the PR.
- No fail state; mistakes cost tips, never progress.
