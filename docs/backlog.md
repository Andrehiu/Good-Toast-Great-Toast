# Backlog (orchestrator-owned; Codex reads, does not edit)

Updated 2026-12-21. Order is priority. A task starts only when everything in "After" is merged, because those tasks share files.

## Codex queue
| # | ID | Task | After | Issue/PR |
|---|---|---|---|---|
| 1 | done | 014 bot waits merged then reverted (broke every bot day); CI split: fast checks on CI, bot days in `npm run release` (owner chose A) | | |
| 2 | done | 012 bubble test merged (PR #9) | | |
| 3 | done | 011 + 019 sprites merged (PR #11) | | |
| 4 | done | 022/025 touch base merged (PR #17) | | |
| 4b | done | 016/026 visible butter merged (PR #18); 023 fun simulator merged (PR #20) | | |
| 5 | 027 | Pick a tool, then work one toast (owner approved in prototype) | | #21 |
| 5b | 028 | One-screen kitchen, one two-slot toaster, slim HUD, toast speed 9.0; supersedes 015 and 020 (owner approved) | 027 | |
| 5c | 029 | Two customers at a hatch on the kitchen screen from day 3; counter screen removed (owner approved) | 028 | |
| 5e | 030 | Art for hands-on ingredients (art lane) | | #24 |
| 5f | 031 | Hands-on ingredients one per level: honey D8, banana D9, grated cheese, smashed avocado (owner direction) | 028, 030 | |
| 5d | 020 | Superseded by 028 (close #16 once 028 is assigned) | | #16 |
| 6 | 015 | Superseded by 028 | | |
| 7 | 008 | Hints: only what 022 does not cover (re-spec after 022) | 022 | |
| 8 | 007 | Feel: only what 022 does not cover (re-spec after 022) | 022, 015 | |
| 9 | 017 | Patience shown on the customer | 008, 015 | |
| 10 | 018 | Recipe card on unlock | 008 | |
| 11 | 040 | End-of-day screen fits 844x390 (clipped content, Read reviews unreachable) - game-breaking | 029 (#30) | |
| 11b | S1 | Audio dies after a call or app switch and never resumes - game-breaking (card S1 in docs/tasks/sound-feel-cards.md) | 040 | |
| 12 | 041 | How-to-play cards and clipped title | S1 | |
| 13 | 042 | Cost chip, no negative bank | 041 | |
| 14 | 043 | Payout pill | 042 | |
| 15 | 044 | One hint at a time | 043 | |
| 16 | 045 | Hide locked shelf | 044 | |
| 17 | 046 | Arrival cue | 045, 023 report, 024 tuning | |
| 17b | 050 | One-way station line (owner picked A, 2026-12-21); needs owner ship; then 051 upgrades, 052 seasons, 053 cook | 029 (#30), 045 | |
| 17e | 061 | Light and shadow pass (owner picked A, 2026-12-21); look change, needs owner ship; runs now, before 050 | none | |
| 17f | 062 | 3/4 top-down view (owner picked C): PLAN, redo sprites once together with 050; owner sees one station-line mock before Codex starts | 050, 061 | |
| 17c | 055 | Café cat A, shelf cat (owner approved preview 2026-12-21); needs owner ship; B wandering later | 050, 053, 054 | |
| 17d | 057 | Regulars' Book (owner picked A); then 058 Toast Atlas, then 059 café look choices (owner picked 6 and 8, 2026-12-21). Cosmetic rewards only; needs owner ship | 050 (058 after 057; 059 after 051, 057) | |
| 18b | F1-F5 | Game-feel fixes (docs/tasks/game-feel-cards.md): F1 knife swipe start zone (real bug, Lane C, first), F2 silent moments (folded into S2), F3 text pile-up (folded into 044), F4 spread brush speed (Lane A), F5 tap halo (Lane C, after F1) | F1 now; F4/F5 when their lane frees | |
| 18c | F6 | Tap to send bread/eggs (gameplay; owner approved the idea; build OK, merge waits for ship), Lane C, input.ts | F1, F5 | |
| 18d | F3b | Day-1 hint bubble still covers the toaster dial words in one screenshot (044 merged); polish follow-up, hint must sit clear of toaster labels | | |
| 18 | S2-S8 | Sound and feel cards in order: S2 silent moments (300 KB budget, LICENSES.md), S4 sizzle volume, S5 burn warning, S6 sound settings, S7 pitch rewards, S8 ambience, then S3 haptics last (iPhone has no vibration API) | 046 | |
Playtest fixes 040-046 and sound cards (owner approved 2026-12-21). Three lanes run at once (agent decision 2026-12-21, coordinator-approved; fall back to serial if conflicts bite). Per lane: at most 2 open PRs (one in review, one building), each new task branched from `main`, review fixes before new work; merge `main` into the branch before review; my release check still runs one PR at a time.
- Lane A (screens): 040 -> 041
- Lane B (audio): S1 -> S2 -> S4 -> S5 -> S6 -> S7 -> S8 -> S3
- Lane C (HUD/hints): 042 -> 043 -> 044 -> 045 -> 046 (046 also needs 023 report and 024 tuning, and is a feature: owner "ship")
The "After" column above is superseded by these lanes.

## Stacked branches (owner approved 2026-12-20)
- 029 (screens) may start from 028's branch plus `codex/029-rules` once 028's PR is open.
- 031 may start from 029's branch plus 030's art once both PRs are open.
- Allowed on draft branches only; one PR per task; merge order is parent first (028 → 029 → 031, 030 before 031).
- After a parent merges or changes, sync main into the child, rerun `npm run qa` and `play.spec`, and paste both in the child PR.
- Merges and deploys still need the owner's "ship".

## Owner checks (phone)
- Sound: plays, on time, volume.
- New scale (010) and, once merged, swipe (005) and the one toaster (015).
- Release requirements in `docs/plan.md` (added by 011) need a physical-phone pass.

## Ideas, not specced
- Close-up panel for the toaster dial: Codex advised against a modal for routine toast; revisit only if playtests ask.
- Sweet toast menu, toastie press (need owner OK on economy numbers).
- Short story beats between days.

## Done
001 gitignore · 003 frame spike (no freeze on phone; PR #1 closed) · 004 superseded by 010 · 006 learnings review · 009 part 1 (one CI worker) · 010 café refresh · 013 perf CI budget
