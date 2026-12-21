# Task 059: Café look choices (make the café yours; owner picked idea 8, 2026-12-21)

**Goal:** the player picks how their café looks (curtains, mugs, chalkboard art, shelf items), so it feels like theirs and gives a reason to unlock more.

**Lane:** C (UI; exclusive in src/ui while it runs)

**Start after:** 051 (visible café upgrades) is merged, because upgrades and looks share the same spots, and 057 is merged (book gifts are the first unlocks).

**Needs owner "ship":** yes (new feature). **Looks are free to swap and unlock only through play (book gifts, upgrades already owned).** Nothing is bought with coins in this task; a price for looks is a later owner decision.

**Branch:** `codex/059-cafe-look-choices`, from the latest `main`; push only this branch

**Files you may touch:**
- `src/ui/**`, `src/style.css`, `index.html` (looks picker, applying a look to the scene)
- `src/game/save.ts`, `src/game/types.ts` and tests (optional field for chosen looks)
- `src/art/**` (variants of each look slot, atlases)
- `tests/live/**`

**Files you must not touch:** `.github/`, `.claude/`, `prototypes/`, `src/game/content.ts`, timers, costs, tips, prices

**Owner intent (you choose how it looks):**
- 4 look slots to start: curtains, mug set, chalkboard, shelf decoration. 2 to 3 choices each, one available from the start so nothing is empty.
- Tap a slot in the café to open a small picker; tapping a choice changes the scene right away and can be swapped back any time.
- Choices come from gifts in the Regulars' Book (057) and from upgrades the player already owns (051). Locked choices show as a faint outline with how to get them.
- Looks never affect play: no speed, tips or patience change.
- Old saves load with the default look.

**Done when:**
- `npm run qa` and `npm run release` pass; budget script passes (art must stay inside the 300 KB budget).
- Unit tests: default look on old save; a locked look cannot be chosen; a choice persists on reload.
- A bot day and a touch day play through unchanged.

**Proof:** 844×390 before/after screenshots with two different looks, and the picker open.

**Out of scope:** paid looks, seasonal looks (052), the cat (055), photo (054), new sounds.

**Report back:** open a PR to `main`, then reply on it with what changed, the commands you ran with results, and what you did not do.
