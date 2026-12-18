import './tokens.css';
import './toast.css';
import './motion.css';

const ANIMALS = ['bunny', 'cat', 'bear', 'frog', 'fox', 'owl', 'panda'] as const;
const MOODS = ['happy', 'ok', 'sad'] as const;
export type Animal = (typeof ANIMALS)[number];
export type Mood = (typeof MOODS)[number];

export const SPRITE_NAMES = [
  ...ANIMALS.flatMap((a) => MOODS.map((m) => `customer-${a}-${m}` as const)),
  // toast stack, bottom to top (all share one viewBox; see README)
  'bread-shape',
  'bread-inner',
  'bread-slice',
  'bread-brown-edge',
  'bread-brown-fill',
  'bread-char',
  'bread-crumb',
  'spread-butter',
  'spread-jam',
  'spread-avocado',
  'cheese-slice',
  'cheese-melted',
  'topping-egg-ready',
  'topping-egg-crispy',
  'topping-egg-burnt',
  'bread-crust',
  'toaster-body',
  'toaster-dial',
  'toaster-lever',
  'toaster-glow',
  'steam',
  'crumb',
  'egg-frying',
  'egg-ready',
  'egg-crispy',
  'egg-burnt',
  'egg-whole',
  'egg-shell',
  'carton',
  'stove',
  'pan',
  'bin-bread',
  'tub-butter',
  'tub-jam',
  'tub-avocado',
  'cheese',
  'knife',
  'plate',
  'scene-counter',
  'scene-counter-bar',
  'kitchen-wall',
  'ticket',
  'book',
  'star',
] as const;
export type SpriteName = (typeof SPRITE_NAMES)[number];

const files = import.meta.glob<string>('./sprites/*.svg', { eager: true, query: '?url', import: 'default' });

function urlFor(name: SpriteName): string {
  const url = files[`./sprites/${name}.svg`];
  if (!url) throw new Error(`art: sprites/${name}.svg is missing; run node src/art/build-sprites.mjs`);
  return url;
}

export const sprites = Object.fromEntries(SPRITE_NAMES.map((n) => [n, urlFor(n)])) as Record<SpriteName, string>;

export const customerSprite = (animal: Animal, mood: Mood): string => sprites[`customer-${animal}-${mood}`];

export { ANIMALS, MOODS };

// Bread layers of the toast stack, bottom to top, with the class toast.css drives from --doneness.
// Spreads go after these, then TOAST_CRUST, then cheese and egg toppings on top.
export const TOAST_BREAD = [
  ['toast-slice', 'bread-slice'],
  ['toast-edge', 'bread-brown-edge'],
  ['toast-fill', 'bread-brown-fill'],
  ['toast-char', 'bread-char'],
  ['toast-crumb', 'bread-crumb'],
] as const satisfies readonly (readonly [string, SpriteName])[];
export const TOAST_CRUST = ['toast-crust', 'bread-crust'] as const satisfies readonly [string, SpriteName];
