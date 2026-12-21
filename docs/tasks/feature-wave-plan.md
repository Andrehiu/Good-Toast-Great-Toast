# Feature wave plan (logic first, art on top)

Order: **070 first**, then 051, 052, 053, 054, 055, 057 in parallel (each only its own `src/features/<name>/`), then 059 (needs 051 + 057). One fresh thread per build, branch `claude/<id>`, issue titled `CLAUDE BUILD <id>`. Each merges flagged OFF on green qa; going live = owner "ship" flips the flag in `flags.ts`.
Placeholder numbers for owner: season names/length (052), cook skill/wage/hire cost (053), photo threshold (054), cat lines (055), heart grade threshold (057). Matching Codex tasks `A-<id>-art` open after each merges.
