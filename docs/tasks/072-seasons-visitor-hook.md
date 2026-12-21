# Task 072: Seasons visitor and regulars hook

**Goal:** the season's visiting customer (052) and regulars with hearts (057) actually show up through the existing customer queue.
**Folder:** `src/features/seasons/` and `src/features/regulars/` only; if a queue hook is needed add one emit/one hook function in `src/game/day.ts` guarded by a flag check, no behaviour change when off. **Lane:** C. **Needs owner "ship" to flip flags.**
**Logic:** `seasons`: once per season day, offer the visitor id to the queue as the next customer's face (no payout change). `regularsBook`: a customer whose animal is a known regular uses their favourite order. Both only when the flag is on. Placeholder visitor face = existing face id.
**Done when:** unit tests with a seeded rng (flag off → identical queue to today; on → visitor appears exactly once per season day); a flags-on bot day completes (uses 071 helper).
