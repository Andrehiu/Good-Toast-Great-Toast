# Task 070: Feature foundation (flags, registry, save extras, mount points)

**Goal:** one small shared base so features 051-055, 057, 059 can each be built in their own new folder without touching the same files, and ship OFF until the owner says "ship".
**Builder:** Claude (non-art logic). **Must merge before 051-059 logic builds start.**

**Build:**
- `src/features/flags.ts`: `FlagId = 'upgradesVisible'|'seasons'|'helperCook'|'photo'|'cat'|'regularsBook'|'looks'`; all `false`. `isOn(id)`. Test/dev override only via URL `?flags=cat,photo` (and `?flags=all`). Never persisted. Unit-tested: default all off, override parses, unknown names ignored.
- `src/features/registry.ts`: a feature is `{ id: FlagId; init(ctx): void }`. Registry loads `src/features/*/index.ts` with Vite `import.meta.glob(..., {eager:true})`; calls `init` only when `isOn(id)`. Adding a feature = adding a folder, no shared file edit.
- `ctx` (`FeatureCtx`): `{ getProgress(), update(fn) /* save through persist */, extras<T>(id): T /* read */, setExtras(id, v), on(event, cb), mount(name): HTMLElement|Container }`. Events: `dayStart`, `dayEnd`, `customerServed`, `customerLeft`, `tick`. Hook these from the existing game loop with one-line emits (no behaviour change).
- Save: add optional `extras?: Record<string, unknown>` to `Progress` (`types.ts`) and keep it through `repair()` in `save.ts` (plain JSON only, each value max 4 KB, max 16 keys). Old saves load with `{}`. Test: round trip, old save, junk dropped.
- `mount(name)`: named overlay layers inside the stage, e.g. `hud`, `cafe-back`, `cafe-front`, `modal`. Features draw into a layer by name, never by pixel position of another feature; layout code owns where layers sit.
- Placeholder convention: every placeholder art item is made by `placeholder(label)` from `src/features/placeholder.ts` (drawn as a dashed box with text), and every placeholder number sits in the feature's `numbers.ts` as `export const X = 0; // PLACEHOLDER (needs owner)`.
- With all flags off the live game and all existing tests must behave exactly the same.

**Files you may touch:** `src/features/**`, `src/game/types.ts`, `src/game/save.ts` (+tests), one-line emits in `src/ui/state.ts`/`src/main.ts`, `docs/tasks/`.
**Must not touch:** content.ts economy, art, `.github/`.
**Done when:** `npm run qa` green, a flags-off bot day and touch day unchanged, unit tests above. **Ship class:** invisible refactor, auto-merge on green.
