# Task 057 (logic addendum): Regulars' book

UI art stays with Codex (`057-regulars-book.md`). Claude builds logic + a plain placeholder list.
**Flag:** `regularsBook`. **Folder:** `src/features/regulars/`. **Needs owner "ship".**
**Logic:** per-animal `{seen, hearts 0-3, favouriteOrder}` in extras. Heart earned when a customer is served their favourite order with grade ≥ good (grade threshold placeholder). ≥12 animals listed from `ANIMALS`. Gifts at 3 hearts are keys only (`gift:<id>`) consumed by 059. Old save loads empty. API: `heartsFor(id)`, `giftsOwned()`.
**Done when:** unit tests (hearts cap at 3, favourite order deterministic per animal, old save); flag off → nothing.
