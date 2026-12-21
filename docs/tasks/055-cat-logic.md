# Task 055 (logic addendum): Waffle tap and purr

Art stays with Codex (`055-cafe-cat.md`). Claude builds only the logic.
**Flag:** `cat`. **Folder:** `src/features/cat/`. **Needs owner "ship".**
**Logic:** states `nap → ears → purr → nap`. Tap on Waffle: nap→ears; second tap within 3 s→purr 4 s; taps counted in extras (`taps`). Regulars' cat lines: map `regularId → line` in `numbers.ts` (text placeholder, owner approves). Name tag text "Waffle". Cat is a `placeholder('Waffle')` in mount `cafe-back`. Cat never blocks a station tap (pointer events only on its own box).
**Done when:** unit tests for the state machine and tap counter; flag off → nothing.
