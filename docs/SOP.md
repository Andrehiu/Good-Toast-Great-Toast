# Dev SOP v1.6

How AI-assisted projects run: one coordinator, work in threads, coder and tester sessions; one owner decides. Copy `templates/`
into a new project on day one. Project rules live in its CLAUDE.md; on conflict, ask the owner.

## How this SOP improves
- **Projects are a lab** for learning what works on bigger projects. Process changes run as experiments (`EXPERIMENTS.md`):
  one per release, guess first, number after, "transfers?" verdict.
- **Versioned.** A project's CLAUDE.md says "follows SOP vX"; it upgrades only when the owner asks.
- **Retro row per release** (`docs/retro.md`), required before a release is done; rows without numbers don't count.
- **A problem in 2 retro rows** (any project) becomes a one-line proposal. A manual step in 2 rows becomes a proposed skill
  (sessions don't remember each other; the retro does). The owner approves each change; approved ones bump the version and get
  a `CHANGELOG.md` line naming their source.

## Principles
- The owner's attention is the scarce input; code is nearly free. Aim for fewer, better owner decisions.
- Checking is the work: spend on tests, screenshots and independent checks, not longer instructions.
- Rigour follows reversibility: saved data, privacy and shipping get hard gates; the rest stays light and is fixed forward.
- Enforce, don't remind: a checkable rule becomes a hook or test; the prose stays as fallback.
- Every release leaves something that makes the next cheaper (a check, skill, rule or retro row).
- Make it undoable before gating it: save backups, one-step revert and feature flags turn hard gates into soft ones.
- Gates loosen on numbers only: 3 clean releases in an area (0 rework, 0 slipped bugs) lets the owner drop one layer.

## Roles
| Role | Model | Does | Never |
| --- | --- | --- | --- |
| Planner / coordinator | Opus | The owner's single front door (a project chat). Scopes, writes briefs + handoffs, prioritises the backlog, reviews, ships per the tiers below, keeps ROADMAP + retros + project memory | Edits product code; ships an Owner-ship change without the owner's word |
| Coder | Sonnet (Opus under test, E3), or the builder the owner names (e.g. Codex) | One task, own branch, standalone handoff; reports with numbers | Hands off work; pushes to the live branch |
| Tester | Sonnet | Checks one release: tests, QA, diff scope, phone-size screens, try-to-break, balance if changed | Edits code; pushes |
| Helper / scheduled | Sonnet, set explicitly (never the default) | Audits, scans, sub-tasks a session starts | Decides for the owner; pushes |

- **One front door.** Work runs in threads started by the coordinator; the owner talks only to the coordinator. A single
  long-lived orchestrator session is retired (it re-reads its whole history each wake). State lives in ROADMAP + project memory.
- **Builder owns art and building.** When the owner names a builder (e.g. Codex) for art and code, the planner keeps standards
  (QA, screenshots, tiers) and turns the owner's ideas into briefs of intent (goal, feel, done looks like), not pixel or art direction.
- Coder/tester only if the prompt starts "You are a coder/tester session"; else planner. Hooks tell roles apart by branch
  (`claude/<version>-*` = coder).
- **Handover by file.** Work that moves between sessions goes through a memory/ROADMAP file (state, open PRs, next step, who owns
  each schedule), never through one chat staying alive.
- **One owner per scheduled task.** Each check-in is bound to one thread, so two sessions never act on the same PR; a retired
  thread's schedules are deleted or re-bound in the handover.
- Max 2 coders (3 under test, E6); testers don't count. Fresh planner thread every half day, handing over via ROADMAP "Current
  state" + last 3 retro rows.

## Release lifecycle
Nothing reaches users without a green deploy, and without the owner's word unless it is Auto-ship (step 8).

0. **Explore** (owner says "exploring"): max 3 questions at a time, each with options; show, don't tell; no coder sessions.
1. **Playtest** (owner says so): log notes only (bug / fix / feature / balance) until "done testing", then propose releases.
2. **Brief**: goal, why, done looks like (1–3 KPIs, standing ones from TESTING.md where they exist), stop rule, out of scope,
   open questions. No coder starts without the owner's yes.
3. **Tier**, by files touched:
   - *Trivial* (one line, no logic): planner does it with the owner's OK.
   - *Patch* (no saved data / privacy / build files): coder + `/code-review` self-review + planner spot-check.
   - *Full* (feature, or touches any of those): coder + tester + planner review.
   - Tier is about effort; **ship class** (step 8) is about who says go. Backlog order: game-breaking bugs, then quality of life, then features.
4. **Handoff**: `docs/handoffs/<version>-<topic>.md` from `coder-template.md`. Measure before writing. Push it first.
5. **Coder**: new session, full handoff as first prompt (tasks sent later by message are treated as untrusted and stall).
   Bugs: failing test first (screenshot or bot numbers for visuals/feel/balance). Features: 5-line plan committed first.
6. **Tester** (Full tier): new session from `tester-template.md`; bot only if balance changed.
7. **Review**: spot-check 1–2 numbers, then report to the owner: numbers, coder's 2-line "what changed and why", one ask.
8. **Ship**, by class. Fast-forward the live branch to the tested commit, never another.
   - **Auto-ship:** bug fixes and polish, once tests, release check and CI are all green. Reported in the next morning brief;
     the owner may revert any after the fact.
   - **Owner-ship** (needs "ship"): new features, gameplay or balance changes, money/economy changes, anything that changes
     product direction. Unsure which class: treat as Owner-ship.
9. **Live** only once that commit's deploy run is green.
10. **Retro row.**

Releases touching the same files run one at a time. The slow release check (about 25 min) runs on one PR at a time; others
queue, and the morning brief names the one waiting. Stacked PRs (child on parent) are allowed; when the parent merges, retarget
and resync every child before review.

**Stop rule.** Each brief sets it up front: max fix rounds or 2x the estimate (default: 2 rework rounds or past 3 coder
sessions). On hitting it, ship what works, log the rest in ROADMAP, and the planner re-briefs; no grinding.

## Done, QA and privacy
- One branch per task (`claude/<topic>`). Version bump if users notice (patch = fix, minor = feature).
- One QA command (`npm run qa` or equivalent): unit tests, every screen at phone/tablet size, perf budget, privacy scan. CI runs it.
- Hooks (`.claude/settings.json`, each tested) guard what can't be undone: block pushes to the live branch, privacy scan before
  commit, ask before planner edits to product code (the owner's approval click is the OK for a Trivial change). Fix a misfiring hook; never remove one without the owner's OK.
- Look at a screenshot of every changed screen, not just test results (4 of 12 Overdue releases had problems only visible by
  eye); coders attach 2–3 phone-size shots of changed screens.
- Every slipped bug gets a "Lessons learned" row and a test or QA check.
- A new test or QA check counts only once it has been seen failing; it waits on real game conditions, never fixed delays.
- Balance work: the brief sets target numbers (e.g. win-rate ranges); the bot sweeps the dials in one run instead of one commit per guess.
- Before trusting a metric, write one line on what it can't see (a perf test read 0.95x on a fast PC while a real phone lagged).
- Flaky tests are made deterministic; never skip, disable or loosen a check without the owner's OK.
- Pure logic in pure modules with unit tests.
- Saved data survives updates: additive fields, a repair function, a migration test with an old save.
- Privacy scan from day one, files *and* commit messages: owner's email, private terms (gitignored file + CI secret), pasted user
  data. Never commit personal data; summarise numbers.
- No new network calls, analytics or uploads without the owner's OK. Public repos: secret scanning + push protection.
- Enforce shipping on the host: protect the live branch (PRs only, required checks green, no force-push) so a hook or session
  slip can't ship; Owner-ship PRs wait for the owner's approval there, Auto-ship PRs merge once checks pass.
- The required check must run on every PR: docs-only PRs skip CI, so a required `qa` would block them forever. Use an always-run
  job (it passes fast on docs-only) or path-aware rules.
- Agents sharing the owner's GitHub login tag each comment with a role (`CODEX TASK`, `REVIEW`, `READY`), so the owner can tell who spoke.
- Allowlist: reads, tests and QA run without prompts; push, delete and network still ask.
- Docs-only commits (`*.md`, `docs/`) skip CI. Only live-branch failures go to the owner; the planner handles all branch noise.

## Check-ins and usage
Every planner wake re-reads its whole conversation, so keep wakes few and planners short-lived.

- No start checks; sessions report by message. One fallback check per session (small ~45 min, medium ~75, large ~100), deleted
  when the report arrives; 5 min after any hiccup. Never poll; long jobs run in the background.
- Batch small fixes into one coder. Testers stay lean; extra re-checks only on request.
- Read cheaply: code map first, only the lines needed; filter output to failures and the last result.
- Short CLAUDE.md: project rules only; the SOP is copied to `docs/SOP.md` (sessions only clone their own repo).
- **Pacing applies to the planner/Claude side only:** track Claude usage and stay under its limits. A dedicated builder (e.g. Codex)
  is the coding workhorse with no context beyond coding: no cap on it.
- Tell the owner when a usage warning shows. One docs commit per planner conversation where possible.

## Working with the owner
**Message the owner only** to get a "ship", report something broken, or ask for a choice; everything else waits for the morning brief.
Owners spend their time on gameplay and direction choices; the planner decides the rest.

**Escalate only** what can't easily be undone: saved data, privacy, shipping, product direction, spend over 3 coder sessions per
task, and changes players have already felt (big balance shifts, removed features). Everything else: the planner decides,
logs one line in ROADMAP Decisions, and proceeds. Before asking, check `PILLARS.md` and past Decisions; if they answer it, don't ask.

- **Monthly retro** (first Monday): one page from `docs/retro.md` on what slowed things down, with one rule to add and one to
  remove (before adding a rule, name what it replaces).
- **Shared status board:** one visual page, always current, linked from the morning brief; refreshed with the brief, not at every
  check-in (check-ins post only when something needs the owner).
- **Weekly audit** (scheduled, Sundays 18:39 SGT): a fresh session checks the week's Decisions against this list and posts only
  misclassified items plus one random spot-check to the decisions page. Error rate = flagged ÷ checked; autonomy grows only while it stays low.
- **Decisions digest** in each morning update: decisions made since the last one; the owner may veto any after the fact.
  The **morning brief** also lists what auto-shipped (with its checks), what waits for "ship", and what's broken.
- **Open asks** go on the owner's decisions page (https://claude.ai/artifact/Hn1aTB3JxWJNE8iGjVyVwo) instead of blocking a
  session: `ArtifactData` set in collection `asks`, fields `order, project, from, status:"open", question, context, options[{key,label,note}], multi,
  pick, blocking`. Read answers back (`status:"answered"`, `answers[]`, `note`) at the next wake.
- **Length:** shortest reply that keeps the numbers, the reasoning and the ask. No restating, no repeated asks, no preamble.
- **Pictures first:** status and design reports go out as a diagram, screenshot or visual page; text is the backup. Avoid jargon;
  task cards keep the intent and drop code terms.
- Status: table ≤10 lines, ending with the one ask. Decisions: bottom line, reasoning, alternative, **why this could be wrong** (the strongest case against the pick, one line), plan. Design: 3 options, a pick, owner answers with a letter.
- Push back with numbers, then deliver what was asked.
- **Decision review** before each milestone (new act, major version, or every 5 releases): the planner ranks the past decisions it
  would reverse, with numbers and its own mistakes included, and states where its judgment is weak (feel, real users, momentum).
  The owner picks what to change. Results go in ROADMAP Decisions.
- **Proxies aren't users.** Bots, tests and metrics stand in for players. Before building volume on a user complaint ("bored",
  "too hard"), check what users mean with real signal (a few players' words or their exported stats) and say which proxy a call rests on.
- **Better before more.** Before adding content, use the product once and name what would make it better; more levels didn't fix "repetitive".
- Ship words: "ship" / "ship if all good" = may push live after own review + green QA, then confirm the deploy.
- Visual changes: 2–3 phone-size screenshots. Every report ends with "what only a real device can confirm".
- Teach while building: a new tool or pattern (hook, skill) is walked through with the owner (analogy, commented config, steps).
- Sleep handoff: schedule a morning update (live, what to check on the phone, next). Times in the owner's zone (SGT).

## Writing docs
Cost ≈ words × how often read. Cut always-loaded files for clarity first, tokens second.

| Reader | Examples | Optimise for |
| --- | --- | --- |
| Human, once | Replies, reports, briefs | Conclusion first, plain, short |
| AI, every session | CLAUDE.md, SOP core | Tight: one rule per line |
| AI, on demand | Skills, handoffs, templates | Detail, examples, edge cases; don't trim context a coder needs |

- Give the why in a clause; use numbers, not adjectives; say each rule once and point to it; one word per concept.
- Name the tempting wrong move ("a failing test is never loosened, even if it looks flaky").
- A rule that keeps drifting becomes a hook or test.

## New-project skeleton
| File | Holds |
| --- | --- |
| `CLAUDE.md` | "Follows SOP vX", what it is, live URL, commands, product rules, lessons learned; no SOP repeats |
| `docs/SOP.md` | This SOP at the project's version |
| `PILLARS.md` | One page of taste: who it's for, how it should feel, good/bad examples; agents check it before escalating |
| `ROADMAP.md` | Current state, decisions, plan, parked ideas; history to `docs/roadmap-archive.md` |
| `TESTING.md` | Checklist and standing KPIs per work type (owner-approved once; agents self-check) |
| `CODEMAP.md` | Files + functions with line numbers, script-generated; tests fail when stale |
| `docs/handoffs/` | Coder + tester templates, one file per handoff |
| `docs/retro.md` | One row per release |
| `.claude/settings.json` | Hooks + allowlist |
| `.claude/skills/` | From dev-sop once they exist (phase 2: `/brief`, `/handoff`, `/test-release`, `/retro`) |
| QA script | Tests, phone-size screens, perf budget, privacy scan |
| `.qa-private-terms` | Gitignored; mirrored as a CI secret |

## Rollout
- **Phase 1:** brief, explore mode, retro gate, test/plan first, allowlist, E1 hooks (built hands-on with the owner).
- **Phase 2** (after 2 retro rows): skills, tiers, `docs/SOP.md` copy, trimmed project CLAUDE.md files.

## Open questions
- Does the Overdue QA script become a template?
- Does `.claude/` count as docs or code? Proposed: skills = docs, hooks = code.
