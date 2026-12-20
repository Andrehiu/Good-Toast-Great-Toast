# Task 033: A trash can on the right, no more drag-down to bin (owner playtest)

**Goal:** throwing food away is a deliberate drop onto a real trash can on the right of the kitchen, not a drag to the bottom edge.

**Owner playtest (2026-12-20):** "remove swipe down to throw away. Instead put trash on the right side."

**Where:** folded into 028 (PR #29, one-screen kitchen), because 028 already redoes the kitchen layout in the same files. Do it on `codex/028-one-screen-cafe`.

**Files you may touch:** 028's allowed files; `src/art/build-sprites.mjs` and atlases for a trash-can sprite only.

**Rules:**
- Remove the bottom bin zone (`#binzone` and the "drag below this line" check in `src/ui/input.ts`). Dropping anything near the bottom edge now returns it where it came from.
- Add a trash can at the right end of the kitchen counter, on screen at 844×390 and 667×375 with a 56 px+ target, recognisable by its art (pedal bin, lid).
- Dropping toast, a plate, bread or a pan egg on the trash can bins it exactly as before (same ledger and "nobin" goal rules). The lid opens while something is held over it.
- A drop that misses everything returns the item, as now.

**Done when:**
- A live spec with real touch: a plate dragged to the bottom edge is not binned; the same plate dropped on the trash can is binned and counted.
- `npm run qa` passes; release as in AGENTS.md (the reviewer runs it).

**Proof:** a 844×390 screenshot with the trash can, and the spec output.

**Report back:** in PR #29, with what changed and the commands you ran.
