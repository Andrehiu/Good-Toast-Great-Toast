# Plan: Good Toast, Great Toast v0.1

Goal. A chill, cute, landscape phone game about running a toast café, laid out like Good Coffee, Great Coffee (own art, names and recipes). A customer at the counter orders in riddles; in the kitchen you toast, fry, spread, top and cut by hand while the toaster and egg pan run on their own timers, then send the plates up and serve them. 3-minute days, a shop between days, star reviews that bring new regulars.

**The prototype is the spec.** `prototypes/line.html` (round 6, commit 1091632) and `docs/flows.md` define the rules, numbers and feel. Where this plan and the prototype disagree, the prototype wins unless the owner says otherwise.

Built with pstack's Multi-phase plan playbook. Each PR is one change with its own evidence. Nothing merges or deploys until the owner says "ship".

## Release requirements

Record evidence against the same candidate commit. Leave unverified items open. A bot run cannot establish first-time usability or physical device behavior.

- [ ] A first-time player takes, prepares and serves an order using only in-game guidance. Record where they hesitate.
- [ ] Every interactive object responds immediately to touch. Check valid actions, invalid drops and cancelled gestures.
- [ ] Text, controls and ingredients remain visible without unintended overlap or clipping. Check long orders and full stations at 844×390 and on the target phone.
- [ ] No noticeable freezes in ordinary play. Include first use, the first plate and a full day. Record device and frame gaps against task 003's 250 ms limit.
- [ ] All screens share a consistent visual style. Review start, counter, kitchen, shop, results and overlays together.
- [ ] Complete three consecutive game days on one save without a stuck state or restart.
- [ ] Verify saving, reloading and progression. Compare day, money, unlocks and purchases before and after reopening.
- [ ] Play a complete order on a physical phone using touch, including drag, spread, cut and handoff. Record model, OS and browser.
- [ ] All required automated checks pass on the candidate. Attach the QA results and budget report.

## Decisions

| Decision | Pick | Why | Evidence |
|---|---|---|---|
| Platform | Web game, installable (PWA) | Free, instant updates, iPhone and Android, no store review | Owner's pick |
| Stack | Vite + TypeScript PWA. Play area (counter and kitchen) rendered with PixiJS 8 (WebGL, WebGPU where available) for GPU effects, particles, masks and mesh deformation; DOM for HUD, speech, menus, shop and reviews. Game rules stay in pure src/game, renderer-agnostic. Vitest, Playwright | Owner wants nicer graphics as a web game without losing performance (pick B, switch before v1). DOM/SVG struggles with filters, particles and deformation on phones | PixiJS 8.23 measured: about 100 KB gzip for the WebGL path (163 KB if every renderer chunk loaded) |
| Core loop | One customer at a time, ordering 1 to 3 toasts. Toaster and egg pan run on timers while you spread, top and cut | The fun is order of operations, not reflexes | Prototype rounds 3 to 6; owner picks 1A (with multi-toast orders) |
| Layout | Two screens like the reference: counter (customer, replies, tray of 3 plates) and a long kitchen counter you pan | Owner: "imitate the proportions of Good Coffee" | Prototype round 3 |
| Orders | Words only, often riddles. "Huh?" rewords plainly. Tickets never show icons | Owner pick 1C | Prototype round 2 |
| Toasting | Dial (light, golden, extra), lever down, auto-pop with a ding, 8 s grace then darkens. 20% of orders want soft, untoasted bread | Owner: toasting was too hard and too fast | Prototype round 4 |
| Spreading | Paint where you rub; covered when every corner is painted | Owner pick A | Prototype round 3 |
| Reviews | Every customer leaves stars and a line. The last 20 set the café rating, which unlocks regulars with their own traits | Owner pick 3B, plus a reviews page | Prototype round 6 |
| Orientation | Landscape only. Portrait shows a "turn your phone" screen. The game tries to lock landscape in fullscreen where the browser allows | Owner. Gives a wide counter: bread, 2 toasters, 2 plates and bin in one row | Core prototype, iPhone 13 landscape bot run, 0 errors |
| Controls | Gestures, not taps: swipe to slice and to work the lever, drag and drop for everything else | Owner: "do the actions". Physical actions are the charm of the genre | Gesture prototype: one order completed by drags and swipes only, 0 errors. https://claude.ai/artifact/9MbPGJGkGZzWRGgvqrA9JA |
| Tone | Chill. No game over, no fail screen, no timers that end a run | Owner: "chill and cute". Mistakes cost tips, never progress | Owner |
| Timing windows | Perfect within 4 doneness points, Good within 10, Okay within 18. Egg ready 7 to 16 s, crispy to 24 s, then burnt | Auto-pop makes toast timing about leaving it too long, not reflexes | Prototype round 4 and 5 |
| Day length | 3 minutes (8 AM to 8 PM) | Owner pick 4A: quick phone sessions | Owner |
| Progression | Coins buy equipment and unlock recipes | Owner | Owner |
| Art direction | A, pastel clay | Owner's pick | https://claude.ai/artifact/TK4FyDaGCgFLtfa8169LkB |
| Art details | Warm wood counter; half-strength shine; accessories on regulars only. No faces on toast. Cooking and assembly are the showpiece: smooth animations, and layers (spreads, cheese, egg, cut) drawn to fit the slice, never stacked art | Owner picks 1B 2B 3A and direction after the art kit review | Art kit sheet https://claude.ai/artifact/2onn11qYmco3CxQVaWTquz |
| Build order | One more prototype with the real core loop before P0 | Cheap way to check fun before spending on the proper build | Core prototype: https://claude.ai/artifact/SArEvYNp3JeuPa4wods9oK. Bot served 9 orders in a 1-minute day, all Perfect, 0 errors. The bot is flawless and uses one toaster, so this proves the loop works, not how many a person serves |
| Level ramp | First week hand-tuned, one new thing a day (D1 butter and jam only, D2 dial, D3 soft bread, D4 eggs, D5 two toasts, D6 harder riddles, D7 rush hour); from day 8 a café level raises order size, riddle tier and arrival speed with caps; every 5th day is special | Owner pick A | Reference games ramp by unlocks and busier days; no published schedule found |
| Release | v1 ships when clear: art QA passed (independent Opus review), P1 to P9 done with npm run qa green, bot plays a full day with no errors, and a planner review of the build. Then merge to main and deploy to GitHub Pages | Owner said "ship it when all is clear for a v1" (2026-12-18) | Owner |
| Originality | Same genre and cosy mood as existing café games. Own characters, café, UI, palette and recipes | Copying another game's look or characters is off the table | Owner rule |

Prototypes (throwaway, not committed): toasting mechanic https://claude.ai/artifact/U348Ne9Nddtn76AQZRihDD, art directions above.

## The loop

See `docs/flows.md` for the full run-through. In short:

1. A customer walks up and says their order, often as a riddle, for 1 to 3 toasts. Reply "Coming right up!" or "Huh?" (reworded plainly). Patience starts on the first reply.
2. In the kitchen: bread into a toaster, set the dial, lever down; or bread straight onto a plate for soft orders. Eggs go into the pan.
3. While those run: rub spreads, tap toppings, swipe the knife (straight = rectangles, diagonal = triangles).
4. Swipe a plate up: it lands on the counter tray (holds 3). Drag each plate to the customer; each is matched to the toast it fits best.
5. Pay = price × (1 + doneness tip − mistakes − slowness), never below half. Mistakes lower the tip, never fail the order.
6. The customer leaves a review. At 8 PM, customers already ordering stay; then the ledger, a daily goal bonus and the shop.

## Economy (prototype values; changes only with owner OK)

| Item | Value |
|---|---|
| Prices | Butter $4, Jam $5, Sunny (egg) $5, Cheesy $6, Egg & cheese $7, Avo egg $8 |
| Doneness tip | Perfect +50%, Good +20%, Okay 0, Off or burnt −30% |
| Ingredient cost | bread $0.40, butter $0.20, jam $0.30, avocado $0.50, cheese $0.30, egg $0.40 (≈10% of revenue) |
| Daily goal | one of: perfect toasts, customers, no bin, tips. +$5 |
| Shop | recipes $15 / $20 / $30; knife $15, chairs $20, longer hours $25, second pan $30 |
| Regulars | fox at 3.5★, owl at 4★, panda critic at 4.5★, from 5 reviews |

Bot measure, 1-minute days: about $22 to $29 profit a day, so 1 or 2 buys a day. Real 3-minute days with a person playing set the final numbers in P5/P6.

Fix in the real build (found in round 6): all three regulars unlocked on the same day (stagger them, one per day at most); long 2-toast orders overflow the speech bubble; the second riddle lowercases its first letter.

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
- [ ] Change: the chosen style (A, pastel clay) as a small kit. Colour and shadow tokens, rounded font, and the sprites the prototype uses: counter scene (window, counter bar, tray spot), kitchen counter strip, bread bin, toaster (idle, toasting, popped; dial and lever as separate parts), bread slice with face at doneness 0 / light / golden / extra / burnt, egg carton, stove with pan, fried egg (frying, ready, crispy, burnt), spread tubs (butter, jam, avocado) and paint colours, cheese, knife block, plate, customers bunny, cat, bear, frog, fox, owl, panda (happy, ok, sad; big, 74% of screen height on the counter), speech bubble, receipt ticket, recipe book, star.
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
- [ ] Change: a 3-minute business day, one customer at a time, orders of 1 to 3 toasts, patience meter, reviews and star rating. A customer who waits long gets a sad face and a smaller tip, and still stays. End-of-day ledger: prices, tips, ingredients, goal, profit; today's reviews.
- [ ] Verify, unit: day ends at 180 s; nobody leaves unserved; same seed gives the same day.
- [ ] Verify, live: bot plays a full 3-minute day at 250 ms reaction. Pass if it reaches the summary with no errors and earns a profit; report the number (customers, toasts, perfect, profit). No money target yet: prototype prices are kept, and a person playing on a phone sets the target. Do not retune the economy without owner OK.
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

Café décor, story, sweet toast (owner pick 2C, after the base game), more than 7 recipes, accounts, analytics, ads or payments, App Store builds.

## Open

1. Owner plays the core prototype on a phone: is the loop fun, and how many customers did a real day serve? That number sets the economy.
2. Game name on screen. "Good Toast, Great Toast" is the repo name. Keep it or pick another before P3.

## Notes for the pstack vs dev-sop comparison

- pstack made me build and measure a prototype before writing the plan. dev-sop would have asked questions first and written a brief.
- pstack's per-PR unit, live and perf boxes are stricter than dev-sop's tiers. Each PR needs a measured perf baseline.
- The owner changed the core loop and the controls after two prototype rounds. The prototype cost about 10 minutes and caught it before any build.
- pstack wants subagents for code. This session runs without them unless the owner asks, so code PRs will run inline.
