# Task 055: Café cat, version A: the shelf cat (owner approved the preview 2026-12-21)

**Goal:** a cute cat lives in the café, naps on a shelf, purrs when tapped, and regulars sometimes ask after it, so the café feels lived in.

**Reference:** the owner's preview page "Café cat, version A" (look checklist and four-step storyboard).

**Lane:** C (HUD/UI; exclusive: runs alone in the UI once 045 is merged, because it touches src/ui/**)

**Start after:** 050 (station line) and 053 (hired cook) are merged; 054 (photo moment) is merged or open, because all three touch the same screen. UI lane, one at a time.

**Needs owner "ship":** yes (new feature). Version B (wandering, may block stations) and C (calm bonus) are later, not part of this task.

**Branch:** `codex/055-cafe-cat`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/**`, `src/style.css`, `index.html` (cat placement, tap handling, speech lines)
- `src/art/**` for the cat art and atlases, `src/art/sfx.ts` and `public/audio/` for one soft purr
- `src/game/reviews.ts` and its test (regular lines only, if that is where they live)
- `tests/live/**`

**Files you must not touch:** `.github/`, `.claude/`, `prototypes/`, any number in `src/game/content.ts`, timers, costs or rewards

**Owner intent (you choose how it looks):**
- The cat is a chonky grey British Shorthair: round face, plush cheeks, big amber eyes, soft and super cute. Original character: use no real cat's face, name or branding. Colours and shapes are your call.
- One spot on the station line (a shelf near the Spread station is the suggestion). It is asleep until tapped.
- Tap: ears perk up, eyes open, a short soft purr and small hearts, then it settles back to sleep.
- Now and then (not every customer) a regular says one short line about the cat.
- The cat's name is **Waffle** (owner choice, 2026-12-21). It wears a tiny collar name tag that reads "Waffle", legible at 844×390 and not a pixel-level spec; regulars use the name in their lines.
- It never blocks a station, never moves, and changes no money, timer or score.

**Done when:**
- At 844×390 and 667×375 the cat is visible and its tap target is 44 px or more, without covering a station or the hatch.
- Tapping the cat plays the purr and the awake and purr states; a bot day and a touch day still play unchanged.
- `npm test`, `npm run typecheck`, `npm run build`, `node scripts/budget.mjs` (300 KB gzip including the purr), `npm run privacy` pass; `npm run qa` and `npm run release` pass because `src/ui` is touched.
- No network calls, analytics or uploads; sound respects the existing sound setting.

**Proof:** screenshots of the three cat states at 844×390, plus the `qa` and `release` results.

**Out of scope:** walking, knocking things over, calm or tip bonuses (B and C), photos, a naming screen (the name is fixed as Waffle).

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
