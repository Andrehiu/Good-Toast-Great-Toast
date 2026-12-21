# Task 059 (logic addendum): Café looks state

Art stays with Codex. Claude builds state + picker with placeholders.
**Flag:** `looks`. **Folder:** `src/features/looks/`. **Needs owner "ship". Start after 051 and 057 logic merged.**
**Logic:** 4 slots (curtains, mugs, chalkboard, shelf), 2-3 choices each, choice 0 always unlocked. Unlock rule: `gift:<id>` from regulars or owned upgrade. `choose(slot, id)` rejects locked; chosen look in extras; old save → defaults. Picker = placeholder buttons in mount `modal`.
**Done when:** unit tests (default on old save, locked rejected, persists); flag off → nothing.
