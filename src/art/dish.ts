// An assembled toast as one dish: which sprites to stack, in what order, for a given order state.
// Game code describes the toast (doneness, spread, toppings, seed, cut); this picks the layers.
import { CHEESE_VARIANTS, EGG_VARIANTS, sprites, type SpriteName } from './index';

export type Spread = 'butter' | 'jam' | 'avocado';
export type EggState = 'ready' | 'crispy' | 'burnt';
export type Topping = { kind: 'cheese' } | { kind: 'egg'; state: EggState };
export type Cut = 'rect' | 'tri';

export interface ToastLook {
  /** 0 soft bread to 1 burnt; toast.css browns the layers from this. */
  doneness: number;
  spread?: Spread;
  /** In the order they went on. Cheese laid over an egg wraps the yolk. */
  toppings?: readonly Topping[];
  /** Any integer; picks the cheese and egg variants so plates differ. */
  seed?: number;
  cut?: Cut;
}

export interface Layer {
  cls: string;
  sprite: SpriteName;
}

const pick = <T>(list: readonly T[], seed: number): T => list[Math.abs(seed) % list.length]!;

/** Layers bottom to top. The spread is a full texture here; to paint it in by hand, swap that layer for a canvas. */
export function toastLayers(look: ToastLook): Layer[] {
  const seed = look.seed ?? 0;
  const toppings = look.toppings ?? [];
  const layers: Layer[] = [
    { cls: 'toast-side', sprite: 'bread-side' },
    { cls: 'toast-slice', sprite: 'bread-slice' },
    { cls: 'toast-edge', sprite: 'bread-brown-edge' },
    { cls: 'toast-fill', sprite: 'bread-brown-fill' },
    { cls: 'toast-char', sprite: 'bread-char' },
    { cls: 'toast-crumb', sprite: 'bread-crumb' },
  ];
  if (look.spread) layers.push({ cls: 'toast-spread', sprite: `spread-${look.spread}` });
  layers.push({ cls: 'toast-crust', sprite: 'bread-crust' });
  toppings.forEach((t, i) => {
    if (t.kind === 'egg') {
      layers.push({ cls: 'toast-top', sprite: `topping-egg-${t.state}-${pick(EGG_VARIANTS, seed)}` });
      return;
    }
    const overEgg = toppings.slice(0, i).some((b) => b.kind === 'egg');
    layers.push({ cls: 'toast-top', sprite: `cheese-${overEgg ? 'on-egg' : 'melted'}-${pick(CHEESE_VARIANTS, seed + 1)}` });
  });
  layers.push({ cls: 'toast-grade', sprite: 'bread-grade' });
  return layers;
}

const stackHTML = (look: ToastLook): string =>
  `<div class="toast" style="--doneness:${look.doneness}">` +
  toastLayers(look).map((l) => `<img class="${l.cls}" src="${sprites[l.sprite]}" alt="">`).join('') +
  `</div>`;

/** Markup for one toast. A cut toast is two copies of the whole stack, each over a crumb cut face. */
export function toastHTML(look: ToastLook, open = true): string {
  if (!look.cut) return stackHTML(look);
  const half = (side: 'a' | 'b'): string => `<div class="half ${side}"><img class="cutface" src="${sprites['bread-cutface']}" alt="">${stackHTML(look)}</div>`;
  return `<div class="toast-cut ${look.cut}${open ? ' is-open' : ''}">${half('a')}${half('b')}</div>`;
}
