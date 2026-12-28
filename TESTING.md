# TESTING.md

Checklist per change type. Coders follow the rows for what they changed; testers check them. Commands are in `AGENTS.md`.

| Change type | Check |
|---|---|
| UI / screens | `npm run qa`; screens at 844x390, text not cut off, 2-3 phone-size screenshots in the PR |
| Anything in `src/`, bot or driver | `npm run release` (about 25 min) passes; one PR at a time |
| Touch / input | `touch.spec.ts` at 844 passes 10 of 10 with `--repeat-each=10` |
| Saved data | Old save loads unchanged, garbage repairs, migration test added |
| Balance / economy | `023` sim report before and after in the PR; numbers in `content.ts` need the owner's OK |
| Touch / input / feel | Run touch and order checks with the human player profile below, not straight-line bot input; fill the feel scorecard in the PR |
| Bundle / assets | `node scripts/budget.mjs`: JS+CSS under 300 KB gzip; new assets listed in `LICENSES.md` |
| Performance | `perf.spec.ts` p95 under 20 ms at 4x throttle; on a shared CPU rerun alone before trusting it |
| Any | `npm run privacy` (files and commit messages) passes |

## Standing KPIs (owner approves once; briefs reuse them; agents self-check)
| Work type | KPI | Threshold |
|---|---|---|
| Fun / pacing | idle share of a day (023 sim) | under ~25% |
| Fun / pacing | busiest 5 s | stays playable (023 report) |
| Perf | frame time p95 at 4x CPU throttle | under 20 ms |
| Size | JS+CSS gzip | under 300 KB |
| Touch | thumb-offset touch test at 844 | 10/10 repeats |

## Human player profile (owner standard, 2026-12-21: all future touch tests and bot days play like a person)
Two profiles, both seeded so a failure can be replayed. `practised` is the default for release bot days, `beginner` for the feel check. Reference code: `docs/reference/human-profile.reference.cjs` (port into `tests/live/driver.ts`, task T1).
| Setting | beginner | practised |
|---|---|---|
| Pause before an action | 600-1400 ms (+1800-3500 after new text) | 220-450 ms (+300-700) |
| Thumb landing error, 1 sigma | 7 px, 4 px low | 3.5 px, 2 px low |
| Drag speed | 320-560 px/s | 700-1250 px/s |
| Path | bowed 5-16% of length, minimum-jerk speed, 60 Hz with jitter | bow 2-9% |
| Overshoot then correct | 30%, 8-18 px | 10%, 4-9 px |
| Released clearly off target | 12%, 25-45 px | 3%, 20-35 px |
| Tap hold | 80-160 ms | 60-110 ms |
Numbers come from common touch-UX figures, not the owner's phone; better once: record the owner playing a day (`docs/touch-qa.md`, "Record a real thumb") and tune both. Never start a swipe at an exact edge; log every gesture (intended vs real point); a retried step counts as a wasted gesture.

## Feel scorecard (fill per build)
1 Touch size >= 44x44 px. 2 Beginner first-try hit rate >= 95% per target. 3 Tap to first visual response <= 100 ms. 4 Frame p95 <= 20 ms at 1x and 4x CPU throttle, per action (drag, spread, cut). 5 Drag follows thumb, item visible above thumb. 6 Sound and sight on every action (20 of 20) and a reason on every refused drop. 7 Next step visible without reading. 8 Wasted gestures per order <= minimum + 1 (minimum 9 for butter toast with a cut). 9 Text >= 11 px (labels >= 10). 10 Layout reads left-to-right, top-to-bottom.
Baseline 2026-12-21: pass 1, 3, 5, 10; watch 4, 6, 7, 8, 9; fix 2 (knife swipe zone, F1).
