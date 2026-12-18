# pstack vs dev-sop, from building P1 to P6

One build session ran this on pstack (vendored skills, `poteto-mode` first, verify boxes per step). The earlier planner session ran dev-sop. This is what the build showed. It is one person's run of one project, so read it as a data point.

## What pstack did better

- **The verify boxes caught real bugs.** Every step had a unit, live and perf box. The live box forced a bot that plays with real touch events, and that found things unit tests could not: the bot hung for 7 minutes because it loaded a toaster while the room was still sliding, and later because the bread bin was off screen when the toaster was in view. Both were bot bugs, but the second one pointed at how fragile "pan then drag" is for a thumb. dev-sop's QA tiers would have run a few clicks and moved on.
- **"Two fixes failed, name the shared assumption."** The bot failed twice at "assemble". The shared assumption was "the toaster is loaded when I get here". Writing that down, instead of adding a third wait, led to the retry-until-loaded check and the fail-fast driver (5 s plus a screenshot).
- **Time-exact toaster and eggs.** The "one 1 s tick equals ten 0.1 s ticks" box forced closed-form timing. The prototype's frame-by-frame warming had a latent bug, seen by reading the code and not run (bread loaded but not yet toasting would warm once 8 s of day time had passed). The box found it before the UI existed.
- **Numbers get a limiter.** "Explain the number" made me say why the full-day bot made $64.50 at first (one toaster, sequential) and fix the bot, not the game's economy.

## What pstack did worse

- **Weight.** About 60 skills are vendored into the repo. This task used four (poteto-mode, create-verification-skill's structure, prove-it-works, attack-the-premise). Loading the rest costs listing tokens every turn and adds nothing to a small web game.
- **Skipped steps.** The bundled scripts are not installed, so playbook steps that call them (`check-playbooks.mjs`, babysit, shipping) were skipped. The todolist ritual added little for a task that already had a numbered plan.
- **Subagent defaults vs the owner's setup.** pstack wants a `poteto-agent` per code task. This build ran inline because the brief was one coherent change set; spawning would have re-read the same prototype four times.
- **Plan boxes that cannot fail.** "Fails above 1 ms per frame" passes at 0.7 microseconds, so it measures nothing. "Frame p95 under 20 ms" in headless Chromium sits at the 16.7 ms vsync interval, so it only shows missed frames. Both are real gates, but weak ones. A bot day's profit has more spread (see below) than the gate width.
- **Plan and prototype disagreed.** The plan mentions "wrong ingredient order lowers the tip" and a third toaster. The prototype has neither. Following "the prototype wins" was right, but pstack's boxes assume the plan is the spec.
- **No test-first for most tests.** "Seen failing once" was done for the P2 skill (remove `#app`, watch it fail). The model tests were written after the code and passed on the first run, so they were not seen failing.

## Numbers from this run

| Measure | Value | What limits it |
|---|---|---|
| Quick 1-minute day, bot | 3 to 4 customers, $24 to $31 profit | bot speed: a toast takes 10 to 14 s in the toaster alone |
| Full 3-minute day, bot | 8 customers, 9 to 10 toasts, all perfect; profit $64.50, $71.10, $66.00 in three runs (plan gate $70 to $100, target $86: met once in three) | bot speed (about 22 s per customer, half of it waiting for the toaster); orders are random, so each run is one sample |
| Tick cost | 0.7 microseconds per frame | trivial entities; the gate is loose |
| Frame p95, 4x CPU throttle | 16.7 ms | headless vsync cap |

## What to keep

1. Verify boxes per step (unit, live with real gestures, perf), kept short.
2. The "name the shared assumption after two failures" rule.
3. A project verify skill with a driver that fails fast and saves a screenshot on failure.
4. Closed-form timing tests ("one big tick equals many small ticks") for any timer-driven game.

## What to drop

1. Vendoring the whole skill library. Keep the few skills a repo uses.
2. Perf boxes with gates that cannot fail. Replace them with a measured baseline and a regression budget.
3. Playbook steps that need uninstalled scripts. Delete them from the checklist instead of writing "skip" each time.
