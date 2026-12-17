# CLAUDE.md: Good Toast, Great Toast

A phone café-sim game about toast: original name, art, characters and recipes.

## Process: pstack (experiment)
- This build runs on pstack, not dev-sop, to compare the two; start each task with the `poteto-mode` skill.
- pstack is vendored in `.claude/skills/` (markdown only; see `PSTACK-SOURCE.md`). Its bundled scripts are not installed, so steps that call them are skipped and noted.
- At the end, write `docs/pstack-vs-dev-sop.md`: what pstack did better, worse, and what to keep.

## Owner rules (override pstack)
- Nothing merges, deploys or goes live until the owner says "ship"; never force-push.
- No personal data in code, commits or logs; no new network calls, analytics or uploads without the owner's OK.
- Ask before deleting any file.
