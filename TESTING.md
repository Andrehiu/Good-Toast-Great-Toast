# TESTING.md

Checklist per change type. Coders follow the rows for what they changed; testers check them. Commands are in `AGENTS.md`.

| Change type | Check |
|---|---|
| UI / screens | `npm run qa`; screens at 844x390, text not cut off, 2-3 phone-size screenshots in the PR |
| Anything in `src/`, bot or driver | `npm run release` (about 25 min) passes; one PR at a time |
| Touch / input | `touch.spec.ts` at 844 passes 10 of 10 with `--repeat-each=10` |
| Saved data | Old save loads unchanged, garbage repairs, migration test added |
| Balance / economy | `023` sim report before and after in the PR; numbers in `content.ts` need the owner's OK |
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
