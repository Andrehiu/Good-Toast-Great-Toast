# Task 073: Realistic prices (economy rescale)

**Goal:** prices feel like a real café today: one toast about $5. Everything else keeps its relative worth, so the game plays the same, just in bigger numbers.
**Owner decision (Andre, 2026-12-21):** "bump up all the prices to more realistic ones, toast is maybe $5 for 1, everything else is good". This card is the owner OK for the economy numbers it lists.
**Lane:** C. **Builder:** Claude (non-art). **Ship class:** economy, changes live play, so the PR stays open until Andre says "ship".

**Rule:** scale all money by about x1.25 so butter toast = $5, rounded to tidy numbers; never change timers, patience, tip percentages or any ratio. Proposed table (builder may adjust by $1 to keep the day balance, and must show before/after):
| Item | Now | New |
|---|---|---|
| Butter / Jam / Sunny | 4 / 5 / 5 | 5 / 6 / 6 |
| Cheesy / Egg&cheese / Avo egg | 6 / 7 / 8 | 7 / 9 / 10 |
| Recipe unlocks 15 / 20 / 30 | | 20 / 25 / 40 |
| Ingredient COST bread/butter/jam/avocado/cheese/egg | .4/.2/.3/.5/.3/.4 | .50/.25/.40/.60/.40/.50 |
| Upgrades knife/chairs/hours/pan2 | 15/20/25/30 | 20/25/30/40 |
| Cook hire / wage per day (053) | 20 / 2 | 25 / 2.50 |
| Daily quest "Earn $n in tips" | n 3-8 | n 4-10 |

**Files you may touch:** `src/game/content.ts`, `src/features/cook/numbers.ts`, tests and fixtures that hard-code money, `docs/`.
**Must not touch:** art, timers, patience, tip rates, save format.
**Old saves:** bank stays as saved (no conversion); say in the PR how an old save feels (richer or poorer relative to new prices) and whether a one-time top-up is needed, as a question for Andre, not a change.
**Done when:** `npm run qa` and `npm run release` pass (bot days, margins and shop affordability checks still sane: first unlock reachable in the same number of days as before, +/- 1 day); show before/after average day profit and day count to first unlock/upgrade.
**Proof:** a table of before/after profit per day and days-to-first-upgrade from the bot, plus screenshots of the menu and shop with new prices.
