import './tokens.css';

const ANIMALS = ['bunny', 'cat', 'bear', 'frog', 'fox', 'owl', 'panda'] as const;
const MOODS = ['happy', 'ok', 'sad'] as const;
export type Animal = (typeof ANIMALS)[number];
export type Mood = (typeof MOODS)[number];

export const SPRITE_NAMES = [
  ...ANIMALS.flatMap((a) => MOODS.map((m) => `customer-${a}-${m}` as const)),
  'bread-shape',
  'bread-crust',
  ...MOODS.map((m) => `face-${m}` as const),
  'toaster-body',
  'toaster-dial',
  'toaster-lever',
  'egg-frying',
  'egg-ready',
  'egg-crispy',
  'egg-burnt',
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
