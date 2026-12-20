# Starter café pacing, days 1–10

Five ten-day campaigns start with seeds 17, 43, 101, 271 and 997. Each day adds its zero-based index to the seed. Reviews, regulars and earnings carry forward. The player buys nothing and uses the starter menu, both toasters and one pan.

Day | Orders | Perfect / Good / Okay (%) | Net coins | Idle (%) | Peak due in 5 s | Longest idle (s) at start (s) | Burnt | Late
---:|---:|---:|---:|---:|---:|---:|---:|---:
1 | 6 | 100.0 / 0.0 / 0.0 | 42.55 | 55.7 | 4 | 12.25 at 7 | 0 | 0
2 | 6 | 100.0 / 0.0 / 0.0 | 59.94 | 56.1 | 5 | 14.5 at 37.75 | 0 | 0
3 | 6 | 100.0 / 0.0 / 0.0 | 65.45 | 50.1 | 6 | 14.5 at 96.75 | 0 | 0
4 | 6 | 100.0 / 0.0 / 0.0 | 58.08 | 49.9 | 6 | 14.5 at 134.75 | 0 | 0
5 | 6 | 100.0 / 0.0 / 0.0 | 72.08 | 46.4 | 8 | 14.5 at 34.75 | 0 | 0
6 | 7 | 100.0 / 0.0 / 0.0 | 71.97 | 44.9 | 8 | 14.5 at 96.25 | 0 | 0
7 | 6 | 100.0 / 0.0 / 0.0 | 87.57 | 45.4 | 8 | 14.5 at 180.75 | 0 | 0
8 | 6 | 100.0 / 0.0 / 0.0 | 72.05 | 45.7 | 8 | 14.5 at 7.25 | 0 | 0
9 | 6 | 100.0 / 0.0 / 0.0 | 78.90 | 39.6 | 8 | 12.25 at 135.75 | 0 | 0
10 | 7 | 100.0 / 0.0 / 0.0 | 75.15 | 41.3 | 8 | 12.25 at 109 | 0 | 0

## What stood out

1. Day 2 has the most waiting at 56.1%. A single extra-toast cycle can leave the player idle for 14.5 seconds.
2. When two-toast orders arrive on day 5, peak demand rises from six to eight actions in five seconds. Median orders served stay at six.
3. Day 9 has the least waiting at 39.6%. By then the player still gets a median 100% Perfect doneness. Accurate dial choices and prompt retrieval make this model optimistic about human performance.

## Reading the numbers

Each column shows the median of five runs. The start time belongs to the run with the median longest wait. Orders count customers, grades count plates by game doneness, and net coins use the day summary including bonuses and costs. Late means a plate handed over below half patience, the game's slow-service threshold.

The model spends 250 ms reacting before each action, plus one second per drag, two seconds per spread or three seconds reading a riddle. It asks for clarification on alternating tier-2 riddles. It prioritizes popped toast and ready eggs, starts other appliances while food cooks and serves the tray together. It never prepares speculative orders.

Idle includes only waiting for customers or cooking, from opening through the summary, including overtime on the final order. Peak counts newly available actions in a rolling five-second window, including work becoming available while hands are busy. Timing uses quarter-second steps.

Regenerate the rows from the repository root with installed dependencies.

```sh
npx esbuild src/game/sim.ts --bundle --platform=node --outfile=/tmp/toast-sim.cjs
node -e "console.log(require('/tmp/toast-sim.cjs').reportRows().join('\n'))"
```
