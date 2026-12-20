# Backlog (orchestrator-owned; Codex reads, does not edit)

Updated 2026-12-19 night. Order is priority. A task starts only when everything in "After" is merged, because those tasks share files.

## Codex queue
| # | ID | Task | After | Issue/PR |
|---|---|---|---|---|
| 1 | 014 | Bot waits on game state, so CI is reliable | | #13 |
| 2 | 012 | Bubble test proves longest line, runs in CI | | PR #9 |
| 3 | 019 | Soften customers, keep 011 equipment (owner chose B) | | PR #11 |
| 4 | 016 | Visible butter | 011 (with 019) | |
| 5 | 005 | Smaller HUD, swipe between rooms (resume) | 014 | #3 (on hold) |
| 6 | 015 | One two-slot toaster, one doneness per order | 014, 016 | |
| 7 | 008 | First-time hints | 005 | |
| 8 | 007 | Interaction feel: snaps, lift above finger, toaster state | 005, 015 | |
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
