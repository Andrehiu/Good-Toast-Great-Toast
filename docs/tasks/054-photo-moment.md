# Task 054 (logic): Photo moment

**Goal:** after a great day (or a 5-star rave) the player can take a keepsake photo of the café.
**Flag:** `photo`. **Folder:** `src/features/photo/`. **Lane:** C. **Needs owner "ship".**
**Logic:** trigger rule `photoWorthy(summary)`: 5-star day or a new regular joins (threshold in `numbers.ts`, placeholder). On trigger show a modal in mount `modal` with a `placeholder('frame')` and a Save button that renders the current stage to a PNG **downloaded locally only, no upload, no network**. Max one offer per day. Photo list not stored (no save growth).
**Done when:** unit tests for the trigger rule; manual screenshot of the modal; flag off → nothing.
**Matching Codex art:** `A-054-art`: frame, sticker, stamp.
