# Task 061: Light and shadow pass (owner picked option A, 2026-12-21)

**Goal:** the café stops looking flat: items sit on the counter, the counter sits under the wall, and the scene feels lamp-lit and cosy.

**Reference:** option A on the owner's picture page "Good Toast: adding depth" (mock in `/mnt/project-files/depth/A.png`; it is an overlay on a screenshot, not final art).

**Lane:** C (UI/art; exclusive in `src/ui` while it runs; runs now, before 050, in its own window, never beside another UI task)

**Needs owner "ship":** yes (changes how the game looks).

**Branch:** `codex/061-light-and-shadow`, from the latest `main`; push only this branch

**Files you may touch:** `src/art/**` (sprite shading, counter and wall art, atlases), `src/ui/**` and `src/style.css` (only to place static shadow or light layers), `tests/live/**`

**Files you must not touch:** `src/game/**`, `.github/`, `.claude/`, `prototypes/`, any number in `content.ts`

**Why it looks flat (measured, day 1):** wall, counter and slots are within 27 brightness steps of each other (237, 210 to 222, 224 of 255); shadows are a thin pale smudge with no direction; panels are flat fills; the wall/counter join is a hard line.

**Owner intent (you choose how it looks):**
- One warm light from the top left, same on every sprite. Soft cast shadows sit under every item, falling to the right.
- The counter is clearly darker than the wall where they meet, and brightens toward the front. The three big surfaces (wall, counter, slots) must read as three different things at a glance.
- Slots look like recessed dishes or mats, not pale cards.
- Hatch and HUD panels lift off the background slightly.
- A soft pool of warm light near the toaster and a gentle vignette. Keep it cosy: no dark or moody corners, text stays easy to read (contrast tests stay green).
- Favour light and background work (counter, wall, slots, panels, shadows, light layers). Shade item sprites only where 062 will not redraw them; 062 redraws most of them.
- Static only: bake shading into sprites and layers. No live blur, no per-frame lighting.

**Done when:**
- Same layout, same touch targets, no gameplay change.
- `npm run qa` passes; JS+CSS stays under 300 KB gzip; frame times in the perf spec do not get worse.
- Looks right on all rooms (counter, kitchen, plating, end-of-day), not only the counter.

**Proof:** before and after screenshots at 844x390, every room, in the PR.

**Out of scope:** new perspective or redrawn shapes (task 062), parallax, new props, sound, any number.

**Report back:** PR to `main`, reply with what changed, commands run with results, what you did not do.
