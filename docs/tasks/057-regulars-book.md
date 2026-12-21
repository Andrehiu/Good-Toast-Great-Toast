# Task 057: Regulars' Book (collect your café friends; owner picked idea A, 2026-12-21)

**Goal:** the café has a book of regular customers the player fills over many days, so there is someone to befriend and a long goal to come back for.

**Reference:** owner's retention page, idea A. Genre idea only: a collection of customers with favourite orders and small stories. No borrowed names, characters or art.

**Lane:** C (UI; exclusive in src/ui while it runs)

**Start after:** 050 (station line) is merged. UI lane, one at a time.

**Needs owner "ship":** yes (new feature, save format grows). **No money, tip or price changes in this task**; rewards are cosmetic only. Anything that pays coins comes back to the owner first.

**Branch:** `codex/057-regulars-book`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/**`, `src/style.css`, `index.html` (book screen, heart pop-up, a book button on the café shelf or day summary)
- `src/game/save.ts`, `src/game/types.ts` and their tests (new optional fields only)
- `src/game/regulars.ts` (new: friendship counting, favourite orders) and its test
- `src/art/**` (customer portraits, book art)
- `tests/live/**`

**Files you must not touch:** `.github/`, `.claude/`, `prototypes/`, any number in `src/game/content.ts`, timers, costs, tips or prices

**Owner intent (you choose how it looks):**
- About 12 original animal customers at first, built to grow past 20. Today there are 3 regulars (Fox, Owl, Panda critic); keep their traits as they are and add the rest as plain friendly visitors with a name, a favourite order and one quirk line. Each has a page.
- Friendship: 3 hearts per customer. A heart is earned when you serve them their favourite order well (decent or better); never lost, never reduced by a bad serve. Mistakes just don't add a heart.
- A heart pop-up appears on the customer at the hatch ("Bun loves this one"). The day summary shows who gained a heart.
- Page 3 hearts: a short story line from that customer and a small cosmetic gift for the shelf (a mug, a plant, a photo frame). Gifts only decorate; they change no numbers.
- Unmet pages show a silhouette and a hint ("visits after day 4"). One new visitor at a time, in line with "one new thing a day".
- The book opens from one button; closing returns to where you were. Works at 844×390 with 44 px touch targets.
- Old saves load unchanged: new fields are optional with safe defaults. A save from before this task opens the book with only the 3 original regulars met, as they were.

**Done when:**
- `npm run qa` passes; `npm run release` passes (touches src/).
- Unit tests: hearts only go up; old save without the new fields loads; same seed gives same visitors.
- A bot day and a touch day play through unchanged.

**Proof:** 844×390 screenshots of the book (one page open, one silhouette), the heart pop-up, and a unit-test run showing the old-save case.

**Out of scope:** coins or tips as rewards, new recipes, chapters (056), cat (055), seasons, sound, any new network call.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
