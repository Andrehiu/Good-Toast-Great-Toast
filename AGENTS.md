# AGENTS.md: Good Toast, Great Toast

A phone café-sim web game about toast (Vite + TypeScript + PixiJS), with original name, art, characters and recipes.
Claude plans and reviews; Claude Code and Codex build in parallel git worktrees, one task spec each in `docs/tasks/`.

## Verify your own work
- Run `npm test` (Vitest, under a minute) after every change, because it covers the game rules in `src/game`.
- Run `npm run typecheck` before you report, because there is no separate lint script and strict tsc is the lint gate.
- Run `npm run build` before you report, because it also type-checks and catches import and asset errors.
- Run `node scripts/budget.mjs` after `npm run build` when you add code or assets, because the JS+CSS budget is 300 KB gzip.
- Run `npm run qa` (about 3 minutes, needs Chromium) when the task touches `src/ui`, `src/art` or `index.html`; CI runs the same fast checks on every PR.
- Run `npm run release` (about 25 minutes) before you report a task that touches `src/`, `tests/live/bot.ts` or `tests/live/driver.ts`, because the full bot days only run reliably on a machine with real CPU time, not on CI; paste its result in the PR.
- If `npm run release` times out on your machine (slow cloud CPU), do not treat that as a failure: write "release: not run reliably here" in the PR, and the reviewer (Claude) runs it before recommending a merge (owner decision 2026-12-20).
- Treat a `tests/live/perf.spec.ts` failure on a busy machine as unproven, because software GL on a shared CPU doubles frame times; rerun it on its own before you report it. In a cloud workspace without a GPU, report the perf numbers instead of treating them as a pass or fail.
- Run `npm run privacy` before you report, because it scans tracked files and commit messages for emails and private terms.

## Folders
- `src/game/`: pure game rules and data (no DOM, no Pixi), each with a `*.test.ts` beside it.
- `src/ui/`: DOM HUD, screens, input, saves and sound wiring, built on `src/game`.
- `src/art/`: Pixi play area, sprites, atlases and sounds; `npm run atlas` rebuilds atlases from `build-sprites.mjs`.
- `tests/live/`: Playwright specs at 844×390 touch plus the bot (`bot.ts`, `driver.ts`); `tests/unit/` holds the sanity test.
- `scripts/`: privacy scan, bundle budget, icon and single-file builders.
- `public/`: PWA manifest, icons and audio, copied to the build as-is.
- `docs/`: plan, flows, research and handoffs; `docs/plan.md` is the source for scope and numbers.
- `prototypes/`: the old single-file prototype, kept as the spec; do not edit.
- `.claude/`: vendored pstack skills and agents for Claude Code; do not edit.
- `.github/workflows/`: CI and the Pages deploy on push to `main`; do not edit without the owner.

## Working rules
- Touch only files named in the task spec, because parallel agents conflict on anything else.
- Commit to your own task branch (`codex/<task>` or `claude/<task>`, from `main`) and push only that branch, because the reviewer reads it from GitHub.
- Codex never merges and never pushes `main`, because the reviewer merges.
- PRE-LAUNCH RULE (owner, 2026-12-21; revert before the game goes fully live): bug fixes and polish (including sound fixes) merge and deploy once tests and fast CI (`qa`) are green, because the base game is not polished yet. The full `npm run release` runs nightly on `main` instead of per PR; if it fails, the reviewer opens a fix task and reports it in the morning brief. Before going fully live, run the pre-launch revert checklist (owner will say so): (1) switch back to release-before-merge, (2) turn on branch protection on main (PRs only, required always-run check; owner clicks, my token can't), (3) re-read this file for other PRE-LAUNCH notes.
- New features, gameplay, balance, economy and direction changes (for example 046 arrival cue) wait for the owner to say "ship", because the owner decides what players feel.
- Never force-push, because other agents and the owner may have built on the branch.
- Codex owns art and look. Task cards state the goal and the owner's intent, not pixel-level art direction; reviews check standards (readability, consistency, tests, spec scope), not taste, because the owner judged Codex better at art (2026-12-21).
- Add no new network calls, analytics or uploads, because the owner allows none without explicit OK.
- Put no names, emails or user data in commits, code or logs, because others read the repo and the privacy scan fails on them.
- Ask before deleting any file, because the owner reviews every deletion.
- Do not change economy numbers in `src/game/content.ts` without the owner's OK, because they are tuned against the bot.
- Keep files under 800 lines, because large files cause merge conflicts between parallel agents.
- If you stop before the task is done, commit, push your branch and add a `## Handoff` section to the task file (done, next step, blockers), because the next agent may be a different model with no chat history.
- To continue someone else's task, check out their branch and start from its `## Handoff` section, because that is the only shared memory.
- Report what changed, what you verified (commands and results) and what you did not do, because that is the review input.

## PR loop with the reviewer
- Every `CODEX TASK` issue or comment has `Lane: A|B|C|D` on its own line under the title, because the checker claims at most one task per lane per run (A screens, B audio, C HUD/hints, D merge-only).
- Claude also builds (owner, 2026-12-21): `Claude claimed <id>` on a task issue counts as a claim exactly like `Codex claimed <id>`; skip any task that has either. Claude picks only small fix/polish tasks Codex has not claimed, max 2 per day, and stops on the owner's "pause builds". Codex running out of usage is fine; Claude must not run out.
- Features 050-055 and 057-059 are approved to build (owner, 2026-12-21): start when their "Start after" is met, without asking. Their PRs stay open and unmerged until the owner says "ship", because merging to `main` deploys.
- Do not wait for review (owner approved 2026-12-21): each lane may hold 2 open PRs, one in review and one being built. Branch every new task from `main`, never from an unreviewed PR, so a rejected PR cannot drag the next one. Review fixes (`CODEX TASK <id>` comments on an open PR) come before new work in that lane.
- End every task with a pull request from your task branch to `main`, because the reviewer is woken by PR activity, not by pushes.
- When a PR comment says `@codex`, do what it asks on that PR's branch and push to the same branch, because that comment is the reviewer's fix list.
- Reply on the PR with what changed and the commands you ran with results, because that reply is the review input.
- Never report "no change needed" without the proof the spec's "Done when" asks for, because a claim without a test counts as unfinished.
- Stop after 2 fix rounds on one PR and add a `## Handoff` to the task file, because the owner decides what happens next.

## Process
- Follows dev-sop v1.6 (`docs/SOP.md`, rules in `CLAUDE.md`); the pstack experiment ended 2026-12-21 at the owner's request. `docs/pstack-vs-dev-sop.md` keeps its notes.
