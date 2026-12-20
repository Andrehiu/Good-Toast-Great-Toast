# Backlog (orchestrator-owned; Codex reads, does not edit)

Updated 2026-12-20. Order is priority. A task starts only when everything in "After" is merged, because those tasks share files.

## Codex queue
| # | ID | Task | After | Issue/PR |
|---|---|---|---|---|
| 1 | done | 014 bot waits merged then reverted (broke every bot day); CI split: fast checks on CI, bot days in `npm run release` (owner chose A) | | |
| 2 | done | 012 bubble test merged (PR #9) | | |
| 3 | done | 011 + 019 sprites merged (PR #11) | | |
| 4 | 022 | Make PR #17 the base: touch controls, first-order hints, release tests (owner decision) | | PR #17 |
| 4b | 016 | Visible butter | | #15 |
| 5 | 027 | Pick a tool, then work one toast (owner approved in prototype) | 022 | |
| 5b | 028 | One-screen kitchen, one two-slot toaster, slim HUD, toast speed 9.0; supersedes 015 and 020 (owner approved) | 027 | |
| 5c | 029 | Two customers queue at once from day 3 (owner approved) | 028 | |
| 5e | 030 | Art for hands-on ingredients (art lane) | 026 | |
| 5f | 031 | Hands-on ingredients one per level: honey D8, banana D9, grated cheese, smashed avocado (owner direction) | 028, 030 | |
| 5d | 020 | Superseded by 028 (close #16 once 028 is assigned) | | #16 |
| 6 | 015 | Superseded by 028 | | |
| 7 | 008 | Hints: only what 022 does not cover (re-spec after 022) | 022 | |
| 8 | 007 | Feel: only what 022 does not cover (re-spec after 022) | 022, 015 | |
| 9 | 017 | Patience shown on the customer | 008, 015 | |
| 10 | 018 | Recipe card on unlock | 008 | |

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
