# Art kit

Style A, pastel clay: soft rounded shapes, one light from the top left, a soft white highlight at half strength, and a warm contact shadow. Peach walls, a warm wood counter, coral appliances, brown ink. No outlines: shapes are separated by colour and shade, and the few strokes are details (crust lip, steam, cut line).

To see it, run `npm run dev` and open:
- `/src/art/sheet.html`: every sprite, the counter and kitchen as in game, toast at each doneness.
- `/src/art/kitchen-demo.html`: one full order played end to end with the layers and `motion.css`.

## Files

| File | What it is |
|---|---|
| `index.ts` | `sprites` (name to URL), `customerSprite()`, `TOAST_BREAD` and `TOAST_CRUST` layer order. Imports the three CSS files. |
| `tokens.css` | colours, shadows, radii, the font face |
| `toast.css` | the toast stack: layers driven by `--doneness`, and the cut |
| `motion.css` | easing and duration tokens, keyframes for cooking and assembly |
| `build-sprites.mjs` | draws every sprite; edit here, not the `.svg` files |
| `retired/` | old toast faces, kept until the owner says they can be deleted |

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

Every toast sprite shares one viewBox (`-10 -10 120 120`). The slice spans 0 to 100, and the margin gives melted cheese room to drip over the edge. Stack the layers with `inset: 0` and they line up. Bottom to top:

1. `bread-slice`: raw bread, crumb and crust.
2. `bread-brown-edge`, `bread-brown-fill`, `bread-char`: browning. Set `--doneness` from 0 to 1 on `.toast`, and `toast.css` fades these in so the browning starts at the crust and moves in: the edge is brown by 0.4 (light), the face by 0.8, and char takes over from 0.65 to 1 (burnt). `@property` registers `--doneness`, so a transition on it browns smoothly. Add `.is-toasting` for a 400 ms ease between ticks.
3. `bread-crumb`: pores and specks, so the toast reads as bread at every doneness.
4. Spread, painted inside the crust. `spread-butter`, `spread-jam` and `spread-avocado` are full-surface textures, already clipped to the crumb. Paint the rubbed coverage into an offscreen mask canvas. Each frame, draw the texture into the visible canvas, then draw the mask with `globalCompositeOperation = 'destination-in'`. `kitchen-demo.ts` (`rub()`) does this.
5. `bread-crust`: the crust rim's light and shade, and the lip where crust meets crumb.
6. Toppings, above the crust: `cheese-slice` melting into `cheese-melted` (it drapes over the edge), then `topping-egg-ready`, `-crispy` or `-burnt` (the white spreads toward the crust).

`bread-shape` (whole slice) and `bread-inner` (crumb only) are filled with `currentColor`. Use them as masks or hit areas.

**Cut.** Put two copies of the whole stack in `<div class="toast-cut"><div class="half a">…</div><div class="half b">…</div></div>`. Add `rect` or `tri` when the knife lands, then `is-open`: each half is clipped along the cut and slides apart, so the toppings are cut too. Add the cut class only at cut time, or a seam shows on the uncut toast.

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
  - customers 200×200: head centre (100, 108). About the bottom quarter hides behind the counter.

## Naming

- The file name is the sprite name: lower case, words joined by `-`, `.svg`.
- Variants go last: `customer-<animal>-<mood>`, `egg-<state>`, `topping-egg-<state>`, `spread-<kind>`, `tub-<spread>`.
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
