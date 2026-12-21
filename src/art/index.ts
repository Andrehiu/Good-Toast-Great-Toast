import './tokens.css';
import './cat/waffle.css';
import './toast.css';
import './motion.css';

const ANIMALS = ['bunny', 'cat', 'bear', 'frog', 'fox', 'owl', 'panda'] as const;
const MOODS = ['happy', 'ok', 'sad'] as const;
// Seeded variants, so two plates of the same dish aren't identical.
export const CHEESE_VARIANTS = ['a', 'b', 'c'] as const;
export const EGG_VARIANTS = ['a', 'b'] as const;
export const EGG_STATES = ['ready', 'crispy', 'burnt'] as const;
export type Animal = (typeof ANIMALS)[number];
export type Mood = (typeof MOODS)[number];

export const SPRITE_NAMES = [
  ...ANIMALS.flatMap((a) => MOODS.map((m) => `customer-${a}-${m}` as const)),
  // toast stack (all share one viewBox; dish.ts orders them)
  'bread-shape',
  'bread-inner',
  'bread-side',
  'bread-cutface',
  'bread-slice',
  'bread-brown-edge',
  'bread-brown-fill',
  'bread-char',
  'bread-crumb',
  'spread-butter',
  'spread-jam',
  'spread-avocado',
  'cheese-slice',
  ...CHEESE_VARIANTS.map((v) => `cheese-melted-${v}` as const),
  ...CHEESE_VARIANTS.map((v) => `cheese-on-egg-${v}` as const),
  ...EGG_STATES.flatMap((s) => EGG_VARIANTS.map((v) => `topping-egg-${s}-${v}` as const)),
  'bread-crust',
  'bread-grade',
  'bread-grade-mul',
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

export * from './dish';
