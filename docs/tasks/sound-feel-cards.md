# Sound and feel: Codex task cards (ranked)
**Order update (owner plays on iPhone, which has no vibration API): queue S3 haptics last, after S8. Run S1, S2, S4, S5, S6, S7, S8, then S3.**
Source: code read of src/ui, src/art/sfx.ts, public/audio (2026-12-21). Not heard on a phone. UI lane: one at a time. No new network calls. Economy untouched.

## S1 Audio recovers after the phone interrupts it (top; closest to game-breaking)
Why: sfx.ts resumes the AudioContext only when unlockAudio() runs (screens.ts:31). After a call, lock screen or app switch, iOS/Chrome suspend it and nothing resumes it, so the whole game can go silent until reload. Unverified on device.
Files: src/art/sfx.ts, src/ui/sound.ts, tests/live/sound.spec.ts (new)
Done when: on pointerdown and on visibilitychange to visible, a suspended/interrupted context is resumed; loops (sizzle, scrape) restart if they were meant to be on; spec fakes ctx.state='suspended' and sees 'running' after one tap.

## S2 Fill the silent moments
Why: these actions make no sound today: bin (toast, bread, plate, pan egg), toast/egg onto plate (egg-to-plate, toast-to-plate), moving a plate, a refused drop or "Add bread first" prompt, day summary and star rating, opening book/ticket/reviews, shop buy, day start.
Files: src/ui/input.ts, src/main.ts, src/ui/sound.ts, src/art/sfx.ts, src/art/build-sounds.mjs, public/audio/*, public/audio/LICENSES.md
Done when: new synthesised sounds (thud/whoosh for bin, soft "nope" for refused action, small fanfare for summary, page-flip for popups) each under 20 KB, all through sfx(); each hooked at the call sites above; npm run build budget passes.

## S3 Haptics (Android; iPhone Safari has no vibration API)
Why: zero haptics today (grep for vibrate finds nothing). roadmap already lists "haptics on dial and lever".
Files: src/ui/haptics.ts (new), src/ui/input.ts, src/main.ts, tests/live/haptics.spec.ts (new)
Done when: tiny wrapper around navigator.vibrate (feature-checked, no-op if missing, off when muted): dial tick 8 ms, lever 15 ms, pop/ding 25 ms, serve [10,30,10], refused action 40 ms; no network; spec stubs navigator.vibrate and counts calls.

## S4 Sizzle follows the egg
Why: sizzle.ts comment says code raises volume as the egg browns, but main.ts uses a constant 0.25.
Files: src/main.ts, src/ui/sound.ts
Done when: sizzle volume ramps 0.15 to 0.45 with the most-cooked egg's doneness; stops when the pan is empty.

## S5 Warning before toast burns
Why: player gets a ding at done, but nothing says "about to burn" while the toast sits.
Files: src/main.ts, src/game/events (read only; no rule change), src/art/build-sounds.mjs
Done when: a soft rising tick every 1 s during the last 3 s before burn, once per toast; silent if the toast is already served.

## S6 Sound settings: effects, haptics, separate switches
Why: one mute button; players who want quiet effects or no buzzing have no choice.
Files: src/ui/sound.ts, src/ui/haptics.ts, src/ui/screens.ts, src/style.css
Done when: effects volume slider + haptics on/off, remembered in localStorage like gtgt.muted; mute button still works.

## S7 Combo and doneness-matched pitch
Why: roadmap "doneness-matched ding"; rewards skill. Coins rise in pitch on serve streaks.
Files: src/main.ts, src/ui/input.ts
Done when: ding pitch maps pale to dark across about 4 semitones; serve streak raises coin pitch up to +5 semitones, resets on a bad grade.

## S8 Lo-fi café ambience (new feature, last)
Why: nothing plays between actions; a quiet loop makes the kitchen feel alive.
Files: src/art/build-sounds.mjs, public/audio/ambience.*, src/ui/sound.ts
Done when: synthesised 30 s loop at low volume, ducks under the ding, respects mute, under 150 KB.
