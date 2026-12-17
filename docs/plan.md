# Plan: Good Toast, Great Toast v0.1

Goal. A phone game where you run a toast café for one day. Orders arrive, you toast each bread to the doneness the customer wants, top it, serve it, and earn coins and stars. v0.1 is that one-day loop, playable on a phone browser and installable to the home screen.

Built with pstack's Multi-phase plan playbook. Each PR is one change with its own evidence. Nothing merges or deploys until the owner says "ship".

## Decisions

| Decision | Pick | Why | Evidence |
|---|---|---|---|
| Platform | Web game, installable (PWA) | Free, instant updates, iPhone and Android, no store review | Owner's pick |
| Stack | Vite + TypeScript, DOM/CSS + one canvas where needed, Vitest, Playwright | The game is taps and colour changes. A game engine adds weight it does not use (laziness protocol) | Prototype ran in 1 HTML file, 0 errors |
| Toasting mechanic | **Open: owner picks after playing the prototype.** Recommendation is C (Rush): several toasters at once, tap to pop | Rush adds the juggling pressure the café genre runs on. A and B are single-toaster versions of the same skill | Bot run below. The bot cannot judge feel |
| Timing windows | Perfect = within 4 points of target doneness, Good = within 10 | 250 ms late tap (human reaction) lands Good, on-time lands Perfect | Measured, 27 bot rounds |
| Originality | Own name, art, characters, recipes | Same genre as existing café sims, no copied content | Owner rule |

Prototype (throwaway): https://claude.ai/artifact/U348Ne9Nddtn76AQZRihDD. Its source stays in the session scratchpad and is not committed.

Bot result (headless Chromium, iPhone 13 viewport, 3 rounds per cell):

| Variant | On-time tap | 250 ms late |
|---|---|---|
| A Hold | Perfect ×3 | Good ×3 (+4 to +6) |
| B Pop | Perfect ×3 | Good ×3 (+4 to +8) |
| C Rush | Perfect ×9 | Good ×9 (+4 to +9) |

What this cannot see. Thumb feel, finger drift on a held press, and whether reading three toasters at once is fun or stressful. Those need a real phone.

## Landing order and dependencies

```
P0 scaffold ──┬── P1 game model ──┐
              └── P2 verify skill ─┴── P3 toasting screen ── P4 day loop ──┬── P5 save + install
                                                                           └── P6 art + sound
P7 deploy (after "ship")
```

| PR | Depends on | Files it may touch | Owner review before merge |
|---|---|---|---|
| P0 | none | `package.json`, config files, `scripts/`, `.github/workflows/` | no |
| P1 | P0 | `src/game/**` | no |
| P2 | P0 | `.claude/skills/verify/**`, `tests/live/**` | no |
| P3 | P1, P2 | `src/ui/**`, `index.html`, `src/main.ts` | **yes** (interaction) |
| P4 | P3 | `src/game/day.ts`, `src/ui/**` | **yes** (interaction) |
| P5 | P4 | `src/save/**`, `public/manifest.webmanifest`, service worker | **yes** (saved data) |
| P6 | P4 | `src/art/**`, `public/audio/**` | **yes** (look and sound) |
| P7 | P5, P6 | `.github/workflows/deploy.yml` | **yes** ("ship") |

P1 and P2 are independent and can run in parallel. P5 and P6 are independent once P4 lands.

## P0 Scaffold

- [ ] Depends on: none
- [ ] Files: `package.json`, `vite.config.ts`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `scripts/privacy.mjs`, `.github/workflows/ci.yml`, `.gitignore`
- [ ] Change: empty Vite + TypeScript app with one `npm run qa` command running typecheck, unit tests, live tests at phone size, and a privacy scan of files and commit messages.
- [ ] Result you see: `npm run dev` shows a blank café-coloured page. `npm run qa` passes.
- [ ] Verify, unit: one trivial test runs and is seen failing once.
- [ ] Verify, live: Playwright opens the page at 390×844 and finds the root element.
- [ ] Verify, perf: n/a, nothing to measure yet. Record the empty-page JS bundle size as the baseline.

## P1 Game model

- [ ] Depends on: P0
- [ ] Files: `src/game/types.ts`, `src/game/toaster.ts`, `src/game/grade.ts`, `src/game/orders.ts`, tests beside each
- [ ] Change: the pure game logic, with no DOM. Data shape first:
  - `Bread` table (name, toast speed in doneness per second).
  - `Toaster` state machine: `idle → toasting → popped | burnt`. Doneness 0 to 100. Burnt at 92 or above.
  - `grade(doneness, target)` → Perfect (within 4), Good (within 10), Okay (within 18), Off, or Burnt.
  - `Order` (bread, target doneness, topping, patience seconds).
  - `tick(state, dt)` reducer. Time is passed in, so tests control the clock.
- [ ] Result you see: nothing on screen. The test report.
- [ ] Verify, unit: grading at each boundary; toaster cannot pop twice; burnt is reached by time alone; the reducer gives the same state for one 1 s tick and ten 0.1 s ticks.
- [ ] Verify, live: n/a, no UI.
- [ ] Verify, perf: `tick` over 10,000 frames with 4 toasters. Baseline measured first. Fails above 1 ms per frame.

## P2 Verify skill

- [ ] Depends on: P0
- [ ] Files: `.claude/skills/verify/SKILL.md`, `tests/live/driver.ts`
- [ ] Change: run `/create-verification-skill` to make a project skill that opens the game at phone size, plays it with a bot that taps at a set reaction delay, and saves screenshots. Later PRs use it for their live boxes.
- [ ] Result you see: the skill, plus a screenshot of the P0 page.
- [ ] Verify, unit: n/a.
- [ ] Verify, live: the skill runs against P0 and fails when the root element is removed.
- [ ] Verify, perf: n/a.

## P3 Toasting screen

- [ ] Depends on: P1, P2, and the owner's mechanic pick
- [ ] Files: `src/ui/toaster-view.ts`, `src/ui/order-ticket.ts`, `src/main.ts`, `index.html`, `src/ui/style.css`
- [ ] Change: one counter with the chosen mechanic. Toast colour follows doneness. Order ticket shows the target colour swatch. Tap feedback within one frame. Grade shown on pop.
- [ ] Result you see: you can toast and pop bread on a phone and see Perfect, Good, or Burnt.
- [ ] Verify, unit: view logic is thin. Covered by P1.
- [ ] Verify, live: the verify skill plays 10 orders at 0 ms and 250 ms reaction. Pass if 0 ms gives at least 9 of 10 Perfect and 250 ms gives at least 8 of 10 Good or better. Screenshots at 390×844 and 768×1024.
- [ ] Verify, perf: frame time p95 during a 30 s session, Chromium at 4× CPU throttle. Baseline from P0. Fails above 20 ms. This cannot see a real phone's GPU, so the owner checks on device.
- [ ] Owner review: play it on a phone before merge.

## P4 Day loop

- [ ] Depends on: P3
- [ ] Files: `src/game/day.ts` + test, `src/ui/queue-view.ts`, `src/ui/summary-view.ts`
- [ ] Change: a day is 3 minutes. Customers queue with patience bars. Serve earns coins (base price × grade multiplier) and stars. A customer who waits too long leaves. End-of-day screen shows coins, stars, and best streak. One topping step (butter, jam, or avocado) between pop and serve.
- [ ] Result you see: a full day from open to summary.
- [ ] Verify, unit: day ends at 180 s; coins math per grade; a customer leaves at zero patience; same seed gives the same day.
- [ ] Verify, live: bot plays a full day at 250 ms reaction. Pass if the day reaches the summary screen and earns 40 to 80% of max coins. That range is the first balance target and changes only with the owner's OK.
- [ ] Verify, perf: same probe as P3 over a full day. Fails above 20 ms p95.
- [ ] Owner review: play one full day on a phone.

## P5 Save and install

- [ ] Depends on: P4
- [ ] Files: `src/save/save.ts` + test, `public/manifest.webmanifest`, `public/sw.js`, icons
- [ ] Change: save coins, stars, and day number in localStorage with a version field and a repair function. Web app manifest and service worker so the game installs to the home screen and runs offline.
- [ ] Result you see: close and reopen, progress is kept. "Add to Home Screen" works.
- [ ] Verify, unit: a v1 save loads; a corrupt save repairs to defaults without crashing; unknown fields are kept.
- [ ] Verify, live: verify skill plays a day, reloads, and checks the coins match. Offline reload still loads the game.
- [ ] Verify, perf: first load under 1.5 s on Playwright's "Fast 3G" profile. Baseline from P4.
- [ ] Owner review: saved data is hard to undo once players have it.

## P6 Art and sound

- [ ] Depends on: P4
- [ ] Files: `src/art/**`, `public/audio/**`, `src/ui/style.css`
- [ ] Change: original SVG café, toaster, bread, and customer sprites. Pop, sizzle, and coin sounds made in-house or from a CC0 source with the licence recorded.
- [ ] Result you see: the café looks and sounds finished.
- [ ] Verify, unit: n/a.
- [ ] Verify, live: screenshots of every screen at phone and tablet size. Text contrast at least 4.5:1.
- [ ] Verify, perf: bundle size within 300 KB over the P0 baseline. Frame time as P3.
- [ ] Owner review: look and sound.

## P7 Deploy

- [ ] Depends on: P5, P6, and the owner saying "ship"
- [ ] Files: `.github/workflows/deploy.yml`
- [ ] Change: build and publish to GitHub Pages from the live branch.
- [ ] Result you see: the game at a public URL.
- [ ] Verify, live: the verify skill runs against the deployed URL.

## Out of scope for v0.1

Upgrades and café décor, regular customers and story, more days or levels, accounts, analytics, ads or payments, App Store builds.

## Open

1. Toasting mechanic: A, B, or C. Blocks P3 only. P0 to P2 can start now.
2. Game name on screen. "Good Toast, Great Toast" is the repo name. Keep it or pick another before P6.

## Notes for the pstack vs dev-sop comparison

- pstack made me build and measure a prototype before writing the plan. dev-sop would have asked questions first and written a brief.
- pstack's per-PR unit, live, and perf boxes are stricter than dev-sop's tiers. Each PR needs a measured perf baseline.
- pstack wants subagents for code. This session runs without them unless the owner asks, so code PRs will run inline.
