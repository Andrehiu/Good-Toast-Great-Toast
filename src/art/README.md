# Art kit

Style A, pastel clay: soft rounded shapes, light from the top left, a white highlight and a warm contact shadow. Peach walls, a mint counter, coral appliances, brown ink. No outlines.

See every sprite: `npm run dev`, then open `/src/art/sheet.html`.

## Palette

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#4a2f22` | text, eyes, mouths |
| `--cream` | `#fffaf2` | cards, bubbles, buttons |
| `--wall` / `--wall-deep` | `#ffe3d3` / `#ffd0bd` | back wall |
| `--counter` / `--counter-deep` | `#b8e6d6` / `#8fd1bd` | counter bar |
| `--coral` / `--coral-deep` / `--coral-dark` | `#ff9e85` / `#e8735c` / `#c46a55` | toaster, book, accents |
| `--blush` | `#ffb3b3` | cheeks |
| `--gold` / `--gold-deep` | `#ffc93c` / `#e0913a` | stars, coins |
| `--shadow-color` | `#b0705a` | every shadow; never grey |

Bread doneness, which code blends between at doneness 0, 40, 65, 85 and 100:
`--bread-soft #f8e8c4`, `--bread-light #ecba6e`, `--bread-golden #c4803e`, `--bread-extra #6e401e`, `--bread-burnt #281a12`.

Spreads and toppings: `--spread-butter #fff0a0`, `--spread-jam #ff6f8f`, `--spread-avocado #9fd36b`, `--cheese #ffd25e`, `--yolk #ffc93c`.

## Using sprites

```ts
import { sprites, customerSprite } from './art';
img.src = sprites['toaster-body'];
img.src = customerSprite('fox', 'happy');
```

- Vite inlines small sprites as `data:` URLs that contain quotes. In CSS, always quote them: `url("${sprites.star}")`.
- `bread-shape` is filled with `currentColor`. As an `<img>` it can't take a colour, so tint it with a CSS mask: `background: <doneness colour>; mask: url("${sprites['bread-shape']}") center / contain no-repeat`. Paint spreads in a canvas or element under the same mask. Lay `bread-crust` and a `face-*` on top. `sheet.ts` shows the stack.
- Customers: draw `scene-counter`, then the customer, then `scene-counter-bar` bottom-aligned on top so they stand behind the counter.
- `kitchen-wall` tiles across x; its counter edge is at 37% height, like the kitchen layout.
- Fixed anchor points (in each sprite's viewBox):
  - toaster-body 160×120: dial centre (52, 74); lever groove x 140, y 34 to 84.
  - toaster-dial 40×40: rotate about its centre.
  - stove 200×120: burners at (55, 52) and (145, 52).
  - pan 100×100: bowl centre (50, 48), inner radius 34; an egg at 72% of the pan fits.
  - plate 150×104: toast sits on the well, centre (75, 48).
  - customers 200×200: head centre (100, 108); about the bottom quarter hides behind the counter.

## Naming

- File name is the sprite name: lower case, words joined by `-`, `.svg`.
- Variants go last: `customer-<animal>-<mood>`, `egg-<state>`, `tub-<spread>`, `face-<mood>`.
- Moods are `happy`, `ok`, `sad`.

## Adding or changing a sprite

1. Draw it in `build-sprites.mjs` with the shared helpers (`radial`, `shine`, `ground`, `line`) and the `P` palette. Don't hand-edit the `.svg` files.
2. Run `node src/art/build-sprites.mjs`. It prints the count and total weight.
3. Add the name to `SPRITE_NAMES` in `index.ts`.
4. `npm test` checks that every name has a file, every file has a name, and the total stays under 150 KB.
5. Look at it in the sheet at 48 px tall.

Ids inside each SVG are prefixed with the sprite name, so sprites inlined into one page never clash.

## Font

Fredoka (weights 300 to 700, Latin), self-hosted in `fonts/fredoka-latin.woff2`, copied from the `@fontsource-variable/fredoka` 5.3.1 package. Copyright 2016 The Fredoka Project Authors. Licensed under the SIL Open Font License 1.1; the licence is in `fonts/OFL.txt`. No request goes to a font CDN. Use it through `var(--font)`.
