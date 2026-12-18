# Art kit

Style A, pastel clay: soft rounded shapes, one light from the top left, a soft white highlight at half strength, and a warm contact shadow. Peach walls, a warm wood counter, coral appliances, brown ink. No outlines: shapes are separated by colour and shade, and the few strokes are details (steam, the knife streak).

To see it, run `npm run dev` and open:
- `/src/art/sheet.html`: every sprite, the counter and kitchen as in game, toast at each doneness, and every recipe close up, whole and in both cuts.
- `/src/art/kitchen-demo.html`: one full order played end to end with the layers and `motion.css`.

## Files

| File | What it is |
|---|---|
| `index.ts` | `sprites` (name to URL), `customerSprite()`, variant lists; re-exports `dish.ts`. Imports the three CSS files. |
| `dish.ts` | `toastLayers()` and `toastHTML()`: an order's toast state in, the layers or markup out |
| `tokens.css` | colours, shadows, radii, the font face |
| `toast.css` | the toast stack: layers driven by `--doneness`, and the cut |
| `motion.css` | easing and duration tokens, keyframes for cooking and assembly |
| `build-sprites.mjs` | draws every sprite; edit here, not the `.svg` files |
| `sfx.ts`, `build-sounds.mjs` | the sound player, and the script that synthesises the sounds |

## Palette

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#4a2f22` | text, eyes, mouths |
| `--cream` | `#fffaf2` | cards, bubbles, buttons |
| `--wall` / `--wall-deep` | `#ffe3d3` / `#ffd0bd` | back wall |
| `--counter` / `--counter-deep` / `--counter-edge` | `#e8b688` / `#cf9466` / `#f3cfa6` | wood counter, both screens |
| `--coral` / `--coral-deep` / `--coral-dark` | `#ff9e85` / `#e8735c` / `#c46a55` | toaster, book, accents |
| `--blush` | `#ffb3b3` | cheeks |
| `--gold` / `--gold-deep` | `#ffc93c` / `#e0913a` | stars, coins |
| `--shadow-color` | `#b0705a` | every shadow; never grey |

Bread doneness reference colours, for swatches and tickets: `--bread-soft`, `--bread-light`, `--bread-golden`, `--bread-extra`, `--bread-burnt`. Spreads and toppings: `--spread-butter`, `--spread-jam`, `--spread-avocado`, `--cheese`, `--yolk`.

## The toast stack

An assembled toast reads as one dish, not art pasted on art. Six rules make that happen:
- **One camera.** Every layer is seen from above at the slice's slight tilt, and is lit from the top left.
- **Shapes come from the slice.** Melted cheese and the egg white are offsets of the slice outline with a seeded wobble, so they follow its shoulders and dip. Spreads are clipped to the crumb.
- **Contact.** Each topping carries a short, soft shadow onto whatever is under it.
- **Layers react.** Butter soaks in. Jam pools darker in the middle. Avocado chunks sit sunk in the mash. Cheese laid over an egg wraps the yolk and bulges around it. Cheese drips over the crust only where it overhangs.
- **No inner outlines.** Food layers meet as colour and shade changes, never strokes.
- **Shared light.** `bread-grade` lays one warm light over the whole stack (`mix-blend-mode: soft-light`).

Don't stack by hand. Describe the toast and let `dish.ts` pick the layers:

```ts
import { toastHTML, toastLayers } from './art';
el.innerHTML = toastHTML({ doneness: 0.65, spread: 'butter', toppings: [{ kind: 'egg', state: 'ready' }, { kind: 'cheese' }], seed: plateId, cut: 'tri' });
```

- `seed` picks the cheese variant (`a`, `b`, `c`) and the egg variant (`a`, `b`), so two plates of the same dish differ.
- The order of `toppings` matters: cheese after an egg becomes `cheese-on-egg-*`.
- `toastLayers()` returns the same list as data, for code that builds its own elements. The demo uses it and swaps the spread for a canvas it paints into.

Every toast sprite shares one viewBox (`-10 -10 120 120`). The slice spans 0 to 100, and the margin gives cheese room to drip. Layers bottom to top, with their class:

1. `toast-side` · `bread-side`: the slice's thickness and its soft shadow on the plate. It darkens with doneness.
2. `toast-slice` · `bread-slice`: raw bread, crumb and crust.
3. `toast-edge`, `toast-fill`, `toast-char`: browning. Set `--doneness` from 0 to 1 on `.toast`. The edge is brown by 0.4 (light), the face by 0.8, and char takes over from 0.65 to 1 (burnt). `@property` registers `--doneness`, so a transition on it browns smoothly. Add `.is-toasting` for a 400 ms ease between ticks.
4. `toast-crumb` · `bread-crumb`: pores and specks.
5. `toast-spread` · `spread-*`: full-surface textures, clipped to the crumb. To paint one in by hand, paint the coverage into an offscreen mask canvas with a soft radial brush. Each frame, draw the texture, then draw the mask with `globalCompositeOperation = 'destination-in'`. `rub()` in `kitchen-demo.ts` does this.
6. `toast-crust` · `bread-crust`: the rim's light and shade.
7. `toast-top` · `topping-egg-<state>-<v>`, `cheese-melted-<v>`, `cheese-on-egg-<v>`: above the crust, so cheese drapes over it. `cheese-slice` is the unmelted slice, for the moment it lands.
8. `toast-grade` · `bread-grade`: the shared light.

`bread-shape` (whole slice) and `bread-inner` (crumb only) are filled with `currentColor`. Use them as masks or hit areas.

**Cut.** `toastHTML` with `cut` builds two copies of the whole stack, one per half, each over a `bread-cutface`. When the halves open, a sliver of crumb shows at the cut, and every topping is cut with the bread. In a live game, render the uncut stack until the knife lands. Then add `rect` or `tri`, then `is-open`. Adding the cut class early leaves a seam on the uncut toast.

## Motion

`motion.css` animates only `transform` and `opacity`, so it stays at 60 fps. The demo measured a p95 frame time of 16.8 ms in headless Chromium; a real phone's GPU is not tested. Tokens: `--ease-out`, `--ease-in`, `--ease-in-out`, `--ease-spring`, `--dur-fast` 160 ms, `--dur` 320 ms, `--dur-slow` 560 ms, `--dur-cook` 900 ms.

| Class | Use |
|---|---|
| `gt-drop-in` | bread into the slot, cheese onto toast |
| `gt-lever` + `.is-down` | the lever; set `--lever-travel` |
| `gt-glow` on `toaster-glow` | slots glow while toasting |
| `gt-rise` on `steam` | heat shimmer and pan steam; stagger with `animation-delay` |
| `gt-ding` | the toaster hops on the ding |
| `gt-spring` | toast springs up: move it with a transform on this easing |
| `gt-crumb` on `crumb` | crumbs fly out; set `--dx`, `--dy` |
| `gt-tap`, `gt-shell-l`, `gt-shell-r` | crack: `egg-whole` taps, two `egg-shell` halves fly off |
| `gt-spread`, `gt-wobble`, `gt-bubble` | the white lands and spreads, the yolk wobbles, edge bubbles |
| `gt-state` + `.is-on` | crossfade cooking states: `egg-frying` to `egg-ready` to `egg-crispy` to `egg-burnt` |
| `gt-melt-from`, `gt-melt-to` + `.is-melted` on the parent | cheese melts |
| `gt-carry`, `gt-hop` | move a thing between spots (transform transition), with a hop |
| `gt-swipe` | the knife's streak along a cut |
| `gt-send-up`, `gt-land`, `gt-serve` | plate up to the counter, landing on the tray, served; give the plate and its toast the same `--send-y` in px |

Under `prefers-reduced-motion: reduce`, the durations drop to 0 and the loops stop. States still change, without the travel.

## Sound

13 sounds in `public/audio/`, each as mono `.ogg` (Vorbis) and `.m4a` (AAC, for iOS): crunch, scrape (loop), crack, sizzle (loop), lever, pop, clink, plop, chirp, coin, ding, tick, button. 158 KB in all; a test fails above 250 KB.

All of them are synthesised by `build-sounds.mjs` from noise and sine waves, so they are original, with no third-party licence (see `public/audio/LICENSES.md`). Each is gained so its loudest moment sits at -16 LUFS. Short clicks would need to peak over -1 dBFS to get there, so they're capped and sit a little quieter (crack -20, lever -20, button -19, tick -26). To change a sound, edit its recipe in `SOUNDS` and run `node src/art/build-sounds.mjs`. You'll need ffmpeg.

```ts
import { unlockAudio, preload, play } from './art/sfx';
button.onclick = () => { unlockAudio(); void preload(); };   // browsers keep audio locked until a tap
play('crunch');                                              // small random pitch spread by default
const sizzle = play('sizzle', { loop: true, volume: 0.3 });
sizzle.setVolume(0.8, 3000);                                 // louder as the egg browns
sizzle.stop(300);
```

The only requests are for the game's own files in `public/audio/`.

## Using sprites

```ts
import { sprites, customerSprite } from './art';
img.src = sprites['toaster-body'];
img.src = customerSprite('fox', 'happy');
```

- Vite inlines small sprites as `data:` URLs that contain quotes. In CSS, always quote them: `url("${sprites.star}")`.
- Customers: draw `scene-counter`, then the customer, then `scene-counter-bar` bottom-aligned on top, so they stand behind the counter.
- `kitchen-wall` tiles across x. Its counter edge is at 37% height, like the kitchen layout.
- Anchor points, in each sprite's viewBox:
  - toaster-body 160×120: dial centre (52, 74); lever groove x 140, y 34 to 84; slots x 28 to 70 and 86 to 128 at y 12. `toaster-glow` uses the same box.
  - toaster-dial 40×40: rotate about its centre.
  - stove 200×120: burners at (55, 52) and (145, 52).
  - pan 100×100: bowl centre (50, 48), inner radius 34. An egg at 72% of the pan fits.
  - plate 150×104: the toast sits on the well, centre (75, 48).
  - customers 200×200: head centre (100, 108); mouths sit at y 124 to 142. Draw at 74% of screen height with the top at 1%, so every mouth clears the counter bar (top edge at 56%). Accessories stay above y 145 so they show.

## Naming

- The file name is the sprite name: lower case, words joined by `-`, `.svg`.
- Variants go last: `customer-<animal>-<mood>`, `egg-<state>`, `topping-egg-<state>-<v>`, `cheese-melted-<v>`, `spread-<kind>`, `tub-<spread>`. Seeded variants are single letters.
- Moods are `happy`, `ok`, `sad`.

## Adding or changing a sprite

1. Draw it in `build-sprites.mjs` with the shared helpers (`radial`, `linear`, `shine`, `ground`, `line`, `blur`) and the `P` palette. Light comes from the top left. Use `shine` for highlights; it applies the half strength.
2. Run `node src/art/build-sprites.mjs`. It prints the count and total weight. Random detail (crumbs, seeds) is seeded, so regenerating gives the same files.
3. Add the name to `SPRITE_NAMES` in `index.ts`.
4. `npm test` checks that every name has a file, every file has a name, and the total stays under 150 KB.
5. Look at it in the sheet at 48 px tall.

Ids inside each SVG are prefixed with the sprite name, so sprites inlined into one page never clash.

## Font

Fredoka (weights 300 to 700, Latin), self-hosted in `fonts/fredoka-latin.woff2`, copied from the `@fontsource-variable/fredoka` 5.3.1 package. Copyright 2016 The Fredoka Project Authors. It is licensed under the SIL Open Font License 1.1; the licence is in `fonts/OFL.txt`. No request goes to a font CDN. Use it through `var(--font)`.
