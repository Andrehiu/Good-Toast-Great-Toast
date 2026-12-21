# Task 052 (logic): Seasons

**Goal:** the café has a season that rotates with the day count, each with a festive ticket, a seasonal spread/topping, a wall decor, a visiting customer.
**Flag:** `seasons`. **Folder:** `src/features/seasons/`. **Lane:** C. **Needs owner "ship".**
**Logic:** `seasonForDay(day)`: 8 seasons (names in `numbers.ts`, placeholder), 5 days each, cycle. Provide `currentSeason(): {id, ticketTint, decorKey, visitorId|null, specialRecipeId|null}`. Seasonal special recipe/topping reuses an existing recipe id as stand-in; real new recipes and any price/reward are owner numbers (`PLACEHOLDER (needs owner)`). Decor key and ticket tint are only keys; drawn by placeholder now. Visiting customer appears at most once per season day via the existing customer queue event, never changes payout.
**Done when:** unit tests (day→season is stable and cyclic; flag off → null); screenshot per season banner (placeholder).
**Matching Codex art:** `A-052-art`: ticket look, decor, visitor sprite per season.
