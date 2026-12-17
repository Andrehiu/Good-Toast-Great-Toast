# Plan: Good Toast, Great Toast v0.1

Goal. A chill, cute phone game about running a toast café. Every action is a hands-on gesture: drag pre-sliced bread into the toaster, swipe the lever down, swipe it up at the right colour, drag the toast to a plate, drag ingredients onto it, swipe to cut it into triangles or rectangles as the customer asked, drag the plate to the customer. Business days last 5 minutes: serve as many customers as you can. Bread toasts in the background while you build other sandwiches. Earn coins, then unlock better equipment and new recipes and grow the business.

Built with pstack's Multi-phase plan playbook. Each PR is one change with its own evidence. Nothing merges or deploys until the owner says "ship".

## Decisions

| Decision | Pick | Why | Evidence |
|---|---|---|---|
| Platform | Web game, installable (PWA) | Free, instant updates, iPhone and Android, no store review | Owner's pick |
| Stack | Vite + TypeScript, DOM/CSS + SVG sprites, Vitest, Playwright | Taps, stacking and colour changes. No game engine needed (laziness protocol). SVG stays sharp on every phone | Prototype ran in 1 HTML file, 0 errors |
| Core loop | Several toasters run at once while you assemble sandwiches on plates | The fun is juggling prep while bread toasts | Owner's pick (C) |
| Orientation | Landscape only. Portrait shows a "turn your phone" screen. The game tries to lock landscape in fullscreen where the browser allows | Owner. Gives a wide counter: bread, 2 toasters, 2 plates and bin in one row | Core prototype, iPhone 13 landscape bot run, 0 errors |
| Controls | Gestures, not taps: swipe to slice and to work the lever, drag and drop for everything else | Owner: "do the actions". Physical actions are the charm of the genre | Gesture prototype: one order completed by drags and swipes only, 0 errors. https://claude.ai/artifact/9MbPGJGkGZzWRGgvqrA9JA |
| Tone | Chill. No game over, no fail screen, no timers that end a run | Owner: "chill and cute". Mistakes cost tips, never progress | Owner |
| Timing windows | Perfect within 4 doneness points, Good within 10 | 250 ms late tap lands Good, on time lands Perfect | Measured, 27 bot rounds |
| Progression | Coins buy equipment and unlock recipes | Owner | Owner |
| Art direction | A, pastel clay | Owner's pick | https://claude.ai/artifact/TK4FyDaGCgFLtfa8169LkB |
| Build order | One more prototype with the real core loop before P0 | Cheap way to check fun before spending on the proper build | Core prototype: https://claude.ai/artifact/SArEvYNp3JeuPa4wods9oK. Bot served 9 orders in a 1-minute day, all Perfect, 0 errors. The bot is flawless and uses one toaster, so this proves the loop works, not how many a person serves |
| Originality | Same genre and cosy mood as existing café games. Own characters, café, UI, palette and recipes | Copying another game's look or characters is off the table | Owner rule |

Prototypes (throwaway, not committed): toasting mechanic https://claude.ai/artifact/U348Ne9Nddtn76AQZRihDD, art directions above.

## The loop

1. A customer arrives with a "!" bubble. Tap them and they say their order once in a speech bubble ("Avo toast, extra toasty, cut in triangles, please!"). The order then stays on their ticket: doneness swatch, ingredients in order, cut shape. Only customers whose order you took can be served.
2. Bread comes pre-sliced. Drag a slice from the bread box into a free toaster.
3. Swipe the lever down. It toasts on its own.
4. While it toasts, slice more bread and build other orders on the plates.
5. Swipe the lever up to pop the slice at the right colour. Grade comes from the colour match.
6. Drag the toast to a plate, then drag ingredients onto it. Wrong order or a missing one lowers the tip; it never fails the order.
7. Swipe across the toast to cut it: straight for rectangles, diagonal for triangles, as the ticket shows. Wrong cut lowers the tip.
8. Drag the plate to the customer. Coins = price × grade bonus. Happy customer animation.
9. The business day ends after 5 minutes, then the summary and the shop. Customers keep arriving all day (one every 10 to 18 s, up to 4 waiting); the aim is to serve as many as you can.

## Economy (first balance target, changes only with owner OK)

| Grade | Tip on top of price |
|---|---|
| Perfect | +50% |
| Good | +20% |
| Okay | 0% |
| Off or burnt | −30% (still pays, a cosy café never turns anyone away) |

Day 1 earnings for a typical player: 12 orders a day × $6 average price × 1.2 (mostly Good) = **$86**. 12 orders in 5 minutes is a guess for a new player at about 25 s per sandwich; the core prototype is where we measure it.

| Unlock | Cost | Days to earn at $86 a day | Effect |
|---|---|---|---|
| Jam & honey shelf (2 recipes) | $120 | 1.4 | New recipes, price $7 |
| Third toaster | $180 | 2.1 | One more slice at once |
| Ding bell | $250 | 2.9 | Soft chime when a slice reaches its target. A chill helper |
| Egg pan (2 recipes) | $300 | 3.5 | New recipes, price $9 |
| Speedy toaster | $400 | 4.7 | All toasters 30% faster |
| Bigger board | $500 | 5.8 | One more plate |

Days are counted from a $86 day for simplicity. Real earnings grow as recipes unlock, so later items arrive sooner. Target: every play session of 2 to 3 days ends with something new to buy. The bot checks this in P6.

Starting recipes: butter toast, jam toast, avocado toast. Unlockable in v0.1: honey banana, strawberry cream, egg and cheese, egg and chives. Six ingredients total.

## Landing order and dependencies

```
P0 scaffold ──┬── P1 game model ───────┐
              ├── P2 verify skill ─────┼── P4 counter screen ── P5 day loop ── P6 shop + unlocks ──┬── P7 save + install
              └── P3 art kit (needs art pick) ┘                                                    └── P8 polish: animation + sound
P9 deploy (after "ship")
```

| PR | Depends on | Files it may touch | Owner review before merge |
|---|---|---|---|
| P0 | none | `package.json`, config files, `scripts/`, `.github/workflows/` | no |
| P1 | P0 | `src/game/**` | no |
| P2 | P0 | `.claude/skills/verify/**`, `tests/live/**` | no |
| P3 | P0, art pick | `src/art/**` | **yes** (look) |
| P4 | P1, P2, P3 | `src/ui/**`, `index.html`, `src/main.ts` | **yes** (feel) |
| P5 | P4 | `src/game/day.ts`, `src/ui/**` | **yes** (feel) |
| P6 | P5 | `src/game/shop.ts`, `src/content/**`, `src/ui/shop*` | **yes** (balance) |
| P7 | P6 | `src/save/**`, `public/manifest.webmanifest`, service worker | **yes** (saved data) |
| P8 | P5 | `src/art/**`, `public/audio/**` | **yes** (look and sound) |
| P9 | P7, P8 | `.github/workflows/deploy.yml` | **yes** ("ship") |

P1, P2 and P3 run in parallel after P0. P7 and P8 run in parallel.

## P0 Scaffold

- [ ] Depends on: none
- [ ] Files: `package.json`, `vite.config.ts`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `scripts/privacy.mjs`, `.github/workflows/ci.yml`, `.gitignore`
- [ ] Change: empty Vite + TypeScript app. One `npm run qa` runs typecheck, unit tests, live tests at phone size, and a privacy scan of files and commit messages.
- [ ] Result you see: `npm run dev` shows a blank café-coloured page. `npm run qa` passes.
- [ ] Verify, unit: one test runs and is seen failing once.
- [ ] Verify, live: Playwright opens the page at 844×390 (landscape) and finds the root element.
- [ ] Verify, perf: record the empty-page JS bundle size as the baseline.

## P1 Game model

- [ ] Depends on: P0
- [ ] Files: `src/game/types.ts`, `toaster.ts`, `plate.ts`, `grade.ts`, `orders.ts`, `economy.ts`, tests beside each
- [ ] Change: all game rules as pure code with no screen. Data shape first:
  - `Bread`, `Ingredient`, `Recipe` (bread, target doneness, ordered ingredient list, price) as content tables.
  - `Toaster` state machine: `empty → toasting → ready (popped) | burnt`. Doneness 0 to 100. Burnt at 92 or above.
  - `Plate` state machine: `empty → has toast → building → complete`. Records ingredient order.
  - `grade(doneness, target)` and `assemblyScore(recipe, plate)`.
  - `payout(recipe, grades)` from the economy table above.
  - `tick(state, dt)` reducer. Time is passed in so tests control the clock.
- [ ] Result you see: the test report.
- [ ] Verify, unit: grade at each boundary; a toaster cannot pop twice; burnt is reached by time alone; wrong ingredient order lowers the tip but still pays; one 1 s tick equals ten 0.1 s ticks; payout matches the economy table.
- [ ] Verify, live: n/a, no screen.
- [ ] Verify, perf: `tick` over 10,000 frames with 4 toasters and 4 plates. Fails above 1 ms per frame.

## P2 Verify skill

- [ ] Depends on: P0
- [ ] Files: `.claude/skills/verify/SKILL.md`, `tests/live/driver.ts`
- [ ] Change: `/create-verification-skill` makes a project skill that opens the game at phone size, plays it with a bot at a set reaction delay, and saves screenshots.
- [ ] Verify, live: the skill runs against P0 and fails when the root element is removed.

## P3 Art kit

- [ ] Depends on: P0 and the owner's art pick
- [ ] Files: `src/art/tokens.css`, `src/art/sprites/*.svg`, `src/art/README.md`
- [ ] Change: the chosen style as a small kit. Colour and shadow tokens, rounded font, and the first sprites: counter, toaster (3 states), bread slice at 5 doneness steps with faces, 6 ingredients, plate, 2 animal customers (bunny and cat, 3 moods each).
- [ ] Result you see: a sprite sheet page showing every sprite on the counter background.
- [ ] Verify, live: screenshot of the sheet at phone size. Every sprite readable at 48 px.
- [ ] Verify, perf: total sprite weight under 150 KB.
- [ ] Owner review: the look, before any screen is built with it.

## P4 Counter screen

- [ ] Depends on: P1, P2, P3
- [ ] Files: `src/ui/gestures.ts` + test, `src/ui/counter.ts`, `board-view.ts`, `toaster-view.ts`, `plate-view.ts`, `ticket.ts`, `ingredient-bar.ts`, `src/main.ts`, `index.html`
- [ ] Change: the playable counter with a cutting board, 2 toasters, 2 plates, the ingredient bar and order tickets. One gesture module turns pointer input into game actions: swipe (slice, lever) and drag-and-drop (every item has a kind, every drop zone lists the kinds it accepts, the zone lights up while a valid item hovers). Drag follows the finger within one frame. A slow or sloppy swipe still counts: 30 px of travel, any speed. Bread colour follows doneness. Faces on toast smile when perfect.
- [ ] Result you see: you can toast, build and serve sandwiches on a phone.
- [ ] Verify, unit: gesture module maps a recorded pointer trace to the right action; a drop outside any zone returns the item; a drag of the wrong kind is refused.
- [ ] Verify, live: bot serves 10 orders using only real drags and swipes at 250 ms reaction. Pass if every order completes and at least 8 of 10 toast grades are Good or better. Screenshots at 844×390 and 1024×768 (landscape). Every drag item and drop zone at least 56 px.
- [ ] Verify, perf: frame time p95 over 30 s, Chromium at 4× CPU throttle. Fails above 20 ms. A real phone's GPU is not covered, so the owner checks on device.
- [ ] Owner review: play it on a phone. This is where "is it fun" gets answered. The bot cannot judge whether drags feel good under a thumb or whether the board gets crowded with 2 toasters and 2 plates.

## P5 Day loop

- [ ] Depends on: P4
- [ ] Files: `src/game/day.ts` + test, `src/ui/queue-view.ts`, `src/ui/summary-view.ts`
- [ ] Change: a 5-minute business day. Customers queue with a gentle patience meter. A customer who waits long gets a sad face and a smaller tip, and still stays. End-of-day summary: coins, best sandwich, happy customers.
- [ ] Verify, unit: day ends at 300 s; nobody leaves unserved; same seed gives the same day.
- [ ] Verify, live: bot plays a full day at 250 ms reaction. Pass if it reaches the summary and earns $70 to $100 (target $86).
- [ ] Verify, perf: as P4 over a full day.
- [ ] Owner review: play one full day.

## P6 Shop and unlocks

- [ ] Depends on: P5
- [ ] Files: `src/game/shop.ts` + test, `src/content/recipes.ts`, `src/content/equipment.ts`, `src/ui/shop-view.ts`
- [ ] Change: the shop between days with the unlock table above. Unlocked recipes join the order pool. Equipment changes the counter (third toaster, ding bell, speed, extra plate).
- [ ] Verify, unit: cannot buy without coins; each item buys once; equipment effects apply; recipes only appear once unlocked.
- [ ] Verify, live: bot plays 10 days at 250 ms reaction, buying the cheapest item it can. Pass if it buys something new at least every 3 days and owns everything by day 15.
- [ ] Owner review: balance.

## P7 Save and install

- [ ] Depends on: P6
- [ ] Files: `src/save/save.ts` + test, `public/manifest.webmanifest`, `public/sw.js`, icons
- [ ] Change: save coins, day, unlocks in localStorage with a version field and a repair function. Manifest and service worker so it installs to the home screen and works offline.
- [ ] Verify, unit: a v1 save loads; a corrupt save repairs to defaults; unknown fields are kept.
- [ ] Verify, live: play a day, buy an item, reload, check coins and unlocks match. Offline reload works.
- [ ] Verify, perf: first load under 1.5 s on Playwright's Fast 3G profile.
- [ ] Owner review: saved data is hard to undo once players have it.

## P8 Polish: animation and sound

- [ ] Depends on: P5
- [ ] Files: `src/art/**`, `public/audio/**`, `src/ui/style.css`
- [ ] Change: bouncy toast pop, steam, customer hops, coin sparkle. Soft lo-fi sounds for pop, chime and coins, made in-house or CC0 with licence recorded. Motion off under reduced-motion settings.
- [ ] Verify, live: screenshots of every screen at phone and tablet size; text contrast at least 4.5:1.
- [ ] Verify, perf: bundle within 300 KB over the P0 baseline; frame time as P4.
- [ ] Owner review: look and sound.

## P9 Deploy

- [ ] Depends on: P7, P8, and the owner saying "ship"
- [ ] Files: `.github/workflows/deploy.yml`
- [ ] Change: build and publish to GitHub Pages.
- [ ] Verify, live: the verify skill runs against the deployed URL.

## Out of scope for v0.1

Café décor, story and named regulars, more than 7 recipes, accounts, analytics, ads or payments, App Store builds.

## Open

1. Owner plays the core prototype on a phone: is the loop fun, and how many customers did a real day serve? That number sets the economy.
2. Game name on screen. "Good Toast, Great Toast" is the repo name. Keep it or pick another before P3.

## Notes for the pstack vs dev-sop comparison

- pstack made me build and measure a prototype before writing the plan. dev-sop would have asked questions first and written a brief.
- pstack's per-PR unit, live and perf boxes are stricter than dev-sop's tiers. Each PR needs a measured perf baseline.
- The owner changed the core loop and the controls after two prototype rounds. The prototype cost about 10 minutes and caught it before any build.
- pstack wants subagents for code. This session runs without them unless the owner asks, so code PRs will run inline.
