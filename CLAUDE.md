# CLAUDE.md: how to work on Good Toast, Great Toast

Follows **dev-sop v1.6** (copy in `docs/SOP.md`): roles, release lifecycle, definition of done, check-ins, owner interaction.
Rules below are specific to this project; if they conflict with the SOP, ask the owner. Build and verify rules for coders are in `AGENTS.md`.

## What this is
A phone café-sim web game about toast (Vite + TypeScript + PixiJS). Live: GitHub Pages, deployed by `deploy.yml` on push to `main`. Live branch: `main`.
Roles: Claude is planner/reviewer (standards, intent briefs, release checks, merges per ship class); Codex is the builder and owns art and code. Task cards live in `docs/tasks/`, the queue in `docs/backlog.md`, the plan in `docs/roadmap.md`.

## Commands
```bash
npm test               # unit tests
npm run qa             # fast QA: typecheck, tests, build, budget, live specs, privacy (CI runs this)
npm run release        # slow check (~25 min): bot days, one PR at a time
npm run build          # what deploys
```

## Product rules (owner decisions, don't change without asking)
- Ship classes: bug fixes and polish auto-ship once tests and fast CI are green (PRE-LAUNCH: full `npm run release` runs nightly on main, fix task + morning-brief note if it fails; owner switches back to release-before-merge before full launch); features, gameplay, balance, economy and direction need the owner's "ship" (unsure = needs "ship").
- Economy numbers in `src/game/content.ts` change only with the owner's OK.
- JS+CSS budget 300 KB gzip; no new network calls or analytics.
- Backlog order: game-breaking bugs, then quality of life, then features.
- Message the owner only for ship-ready (with screenshots), broken, or a needed choice; the 07:46 SGT morning brief covers the rest and refreshes the status board.

## Lessons learned (each became a check)
| What slipped | Rule |
|---|---|
| Bot waits (014) broke every bot day on CI | Fast checks run on CI; bot days run in `npm run release` |
