# Task 062: Slight 3/4 top-down view (owner picked option C, 2026-12-21)

**Status:** PLAN. Do not start until the owner has seen one mock of the 3/4 station line and said "go". Done once, together with the station-line layout (050), so sprites and layout are redone one time, not twice.

**Goal:** the café has real depth: you see a little of each counter top, not only fronts, like looking down at a bench from slightly above.

**Reference:** option C on the owner's picture page "Good Toast: adding depth". Its mock squashes today's flat sprites; the real thing needs redrawn art.

**Lane:** C (exclusive in `src/ui`), together with 050. Run 061 first.

**Needs owner "ship":** yes (direction and look change).

**Files you may touch:** `src/art/**` (redraw sprites, atlases), `src/ui/**`, `src/style.css`, `index.html`, `tests/live/**`
**Must not touch:** `src/game/**`, `.github/`, `.claude/`, `prototypes/`, numbers in `content.ts`

**Owner intent (you choose how it looks):**
- A gentle tilt: the counter front is a little wider than the back, with a visible counter top and a front edge. A few degrees, not isometric. Same warm, soft style.
- One camera angle for everything, so sprites match. Item drawing: top face plus front face, light from the top left (as 061).
- Touch targets stay 44 px or larger **at the back row too**: size the back row up if perspective would shrink it. No panning at 844x390 and 667x375.
- Same actions and rules as today.
- Show the owner one mock of the 3/4 station line (stations in order, back and front rows) before building the rest.

**Sprites that need a 3/4 redraw (from `src/art/sprites`, 95 files):**
| Group | Files |
|---|---|
| Stations | `scene-counter*`, `kitchen-wall`, `stove`, `pan`, `toaster-body/dial/glow/lever`, `bin-bread`, `carton`, `plate`, `knife`, `ticket`, `book` |
| Tubs and toppings | `tub-butter/jam/avocado`, `honey-jar/drip`, `cheese*`, `cheese-grater`, `avocado-half`, `banana-board-0..6` |
| Bread | `bread-*` (shape, slice, side, crust, crumb, char, cutface, grade) |
| Eggs | `egg-*`, `topping-egg-*` |
| Spreads (drawn on the toast) | `spread-*` (follow the bread top face) |
| Small | `crumb`, `steam`, `star` (likely unchanged) |
| Characters | `customer-*` (21): stay front-facing behind the hatch; only the hatch frame changes. Confirm with the owner. |

**Done when:** every row above is redrawn or explicitly kept, `npm run qa` and `npm run release` pass, budget under 300 KB gzip, touch targets all ≥ 44 px, before and after screenshots in the PR.

**Out of scope:** new tools, rules, animations, parallax (later), a different art style.

**Biggest risks:** the back row shrinking below 44 px; the bread and spreads needing a new top-face shape; the atlas growing past budget.
