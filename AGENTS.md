# AGENTS.md: Good Toast, Great Toast

A phone café-sim web game about toast (Vite + TypeScript + PixiJS), with original name, art, characters and recipes.
One session (Codex or Claude) owns a feature from brief to passing tests; a task spec in `docs/tasks/` holds the brief.

## Verify your own work
- Run `npm test` (Vitest, under a minute) after every change, because it covers the game rules in `src/game`.
- Run `npm run typecheck` before you report, because there is no separate lint script and strict tsc is the lint gate.
- Run `npm run build` before you report, because it also type-checks and catches import and asset errors.
- Run `node scripts/budget.mjs` after `npm run build` when you add code or assets, because the JS+CSS budget is 300 KB gzip.
- Run `npm run qa` (about 3 minutes, needs Chromium) when the task touches `src/ui`, `src/art` or `index.html`; CI runs the same fast checks on every PR.
- Run `npm run release` (about 25 minutes) before you report a task that touches `src/`, `tests/live/bot.ts` or `tests/live/driver.ts`, because the full bot days only run reliably on a machine with real CPU time, not on CI; paste its result in the PR.
- If `npm run release` times out on your machine (slow cloud CPU), do not treat that as a failure: write "release: not run reliably here" in the PR, and the reviewer (Claude) runs it before recommending a merge (owner decision 2026-12-20).
- Treat a `tests/live/perf.spec.ts` failure on a busy machine as unproven, because software GL on a shared CPU doubles frame times; rerun it on its own before you report it. In a cloud workspace without a GPU, report the perf numbers instead of treating them as a pass or fail.
- Run `npm run check` before you report and before every push, because it scans files, commit messages and author emails, and checks the code against `security.json`.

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
- Commit to your own task branch (`codex/<task>` or `claude/<task>`, from `main`) and push only that branch, because the owner and checker read it from GitHub.
- Codex never merges and never pushes `main`; a Claude session merges under the ship rules in `CLAUDE.md`.
- PRE-LAUNCH RULE (owner, 2026-12-21; revert before the game goes fully live): bug fixes and polish (including sound fixes) merge and deploy once tests and fast CI (`qa`) are green, because the base game is not polished yet. A fix that touches saved data, privacy, security, build or deploy files still needs "ship". The full `npm run release` runs nightly on `main` instead of per PR; if it fails, the nightly session opens a fix task and tells the owner. Before going fully live, run the pre-launch revert checklist (owner will say so): (1) switch back to release-before-merge, (2) turn on branch protection on main (PRs only, required always-run check; owner clicks, my token can't), (3) re-read this file for other PRE-LAUNCH notes.
- New features, gameplay, balance, economy and direction changes (for example 046 arrival cue) wait for the owner to say "ship", because the owner decides what players feel.
- Never force-push, because other agents and the owner may have built on the branch.
- Codex owns art and look. Task cards state the goal and the owner's intent, not pixel-level art direction; checks look at standards (readability, consistency, tests, spec scope), not taste, because the owner judged Codex better at art (2026-12-21).
- Add no new network calls, analytics or uploads, because the owner allows none without explicit OK.
- Put no names, emails or user data in commits, code or logs, because others read the repo and the privacy scan fails on them.
- Ask before deleting any file, because the owner reviews every deletion.
- Do not change economy numbers in `src/game/content.ts` without the owner's OK, because they are tuned against the bot.
- Keep files under 800 lines, because large files cause merge conflicts between parallel agents.
- If you stop before the task is done, commit, push your branch and add a `## Handoff` section to the task file (done, next step, blockers), because the next agent may be a different model with no chat history.
- To continue someone else's task, check out their branch and start from its `## Handoff` section, because that is the only shared memory.
- Report what changed, what you verified (commands and results) and what you did not do, because that is the review input.

## Every feature or fix
- Claim a task with `Codex claimed <id>` or `Claude claimed <id>` on its issue and skip claimed ones, so two sessions never build the same thing.
- A feature needs the owner's yes before building; bug fixes and polish don't.
- Branch from `main`, one change per branch, and push in the first minutes.
- End with a pull request to `main`: what changed, commands run with results, and what you're unsure of.
- Never report "no change needed" without the proof the spec's "Done when" asks for.
- Stop after 2 fix rounds on one PR and add a `## Handoff` to the task file, because the owner decides what happens next.
- When a PR comment says `@codex`, do what it asks on that PR's branch and push to it.

## Process
- Follows dev-sop v2.8 lite (rules in `CLAUDE.md`).
