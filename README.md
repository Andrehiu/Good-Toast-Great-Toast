# Good Toast, Great Toast

A chill, cute landscape phone game about running a toast café. Web game (installable PWA), Vite + TypeScript.

- `npm run dev`: play locally.
- `npm run qa`: typecheck, unit tests, build, live tests at 844×390, privacy scan. Must pass before any merge.
- Private terms for the privacy scan go one per line in `.privacy-terms` (gitignored).

Plan: `docs/plan.md`. Rules and feel: `prototypes/line.html` and `docs/flows.md` (the prototype is the spec).

Perf baseline (P0, empty page): JS 0.83 kB (0.47 kB gzip), CSS 0.18 kB.
