// Sprite sheet for the owner's look review. Dev only: npm run dev, then /src/art/sheet.html.
import { SPRITE_NAMES, sprites, toastHTML, type SpriteName, type ToastLook, type Topping } from './index';

const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`sheet: #${id} missing`);
  return el;
};

const img = (name: SpriteName, style = '', cls = 'item'): string =>
  `<img class="${cls}" src="${sprites[name]}" alt="${name}" style="${style}">`;

const EGG: Topping = { kind: 'egg', state: 'ready' };
const CHEESE: Topping = { kind: 'cheese' };

// The six recipes, as the game builds them.
type Recipe = Omit<ToastLook, 'doneness'>;
const RECIPES: [string, Recipe][] = [
  ['Butter toast', { spread: 'butter' }],
  ['Jam toast', { spread: 'jam' }],
  ['Sunny toast', { toppings: [EGG] }],
  ['Cheesy toast', { spread: 'butter', toppings: [CHEESE] }],
  ['Egg & cheese', { toppings: [EGG, CHEESE] }],
  ['Avo egg toast', { spread: 'avocado', toppings: [EGG] }],
];
const recipe = (i: number): Recipe => RECIPES[i]![1];
const golden = (r: Recipe, extra: Partial<ToastLook> = {}): string => toastHTML({ doneness: 0.65, ...r, ...extra });

// A lid (owner's question, kept out of v1): a second slice laid on top, turned a little.
const lidded = (r: Recipe): string =>
  golden(r).replace(/<\/div>$/, `${toastHTML({ doneness: 0.65 }).replace('class="toast"', 'class="toast toast-lid"')}</div>`);

const at = (left: number, top: number, h: number, extra = ''): string => `left:${left}cqw;top:${top}cqh;height:${h}cqh;${extra}`;
const box = (left: number, top: number, h: number, inner: string): string => `<div class="item" style="${at(left, top, h, `width:${h}cqh`)}">${inner}</div>`;

// Counter: wall + window, customer, then the bar in front of them, as the game layers it.
$('counter').innerHTML =
  img('scene-counter', '', 'fill') +
  img('customer-bunny-happy', '', 'cust') +
  img('scene-counter-bar', 'left:0;bottom:0;width:100%;height:44%;object-fit:cover;object-position:bottom') +
  `<div class="bubble">Golden and buttery, cut into two little triangles, please!</div>` +
  img('plate', at(48, 66, 26)) +
  box(52.5, 61, 22, golden(recipe(3), { cut: 'tri', seed: 1 })) +
  img('plate', at(68, 66, 26)) +
  box(72.5, 61, 22, golden(recipe(4), { seed: 2 })) +
  img('book', at(2, 70, 24)) +
  img('ticket', at(88, 4, 22)) +
  [0, 1, 2, 3].map((i) => img('star', at(84 + i * 3.6, 28, 6))).join('');

// Kitchen: a squeezed run of the long counter so every station shows in one screen.
const kitchen = $('kitchen');
kitchen.style.background = `url("${sprites['kitchen-wall']}") left top / auto 100% repeat-x`;
kitchen.innerHTML =
  img('bin-bread', at(1, 14, 28)) +
  img('toaster-body', at(17, 12, 30)) +
  // dial on the cream disc at (52,74) of the 160x120 body, lever in its groove at x 140 (body is 40cqh wide)
  img('toaster-dial', 'left:calc(17cqw + 8.25cqh);top:25.75cqh;height:9.5cqh;transform:rotate(60deg)') +
  img('toaster-lever', 'left:calc(17cqw + 31cqh);top:17.5cqh;height:6cqh') +
  img('carton', at(37, 18, 24)) +
  img('stove', at(52, 10, 32)) +
  img('pan', at(54.5, 8, 21)) +
  img('egg-ready', at(57.1, 10.6, 15)) +
  img('pan', at(64.8, 8, 21)) +
  img('egg-frying', at(67.4, 10.6, 15)) +
  img('tub-butter', at(76, 16, 22)) +
  img('tub-jam', at(83, 16, 22)) +
  img('tub-avocado', at(90, 16, 22)) +
  img('cheese', at(1, 48, 14)) +
  img('knife', at(10, 46, 18)) +
  [0, 1, 2].map((i) => img('plate', at(22 + i * 26, 58, 34))).join('') +
  box(27.5, 54, 28, golden(recipe(1), { doneness: 0.4 })) +
  box(53.5, 54, 28, golden(recipe(5), { seed: 3 })) +
  box(79.5, 54, 28, toastHTML({ doneness: 1 }));

// Toast at each doneness, then each recipe at 48 px.
const DONENESS = [['soft', 0], ['light', 0.4], ['golden', 0.65], ['extra', 0.85], ['burnt', 1]] as const;
const cell = (inner: string, label: string): string => `<div class="cell">${inner}<span>${label}</span></div>`;
$('toast').innerHTML =
  DONENESS.map(([label, d]) => cell(toastHTML({ doneness: d }), label)).join('') +
  RECIPES.map(([name, r], i) => cell(golden(r, { seed: i }), name)).join('');

// Close-ups: every recipe whole, cut straight and cut diagonally, on a plate.
const dish = (t: string): string => `<div class="dish">${img('plate', '', 'plate')}<div class="on">${t}</div></div>`;
$('dishes').innerHTML = RECIPES.map(
  ([name, r], i) =>
    `<div class="opt"><b>${name}</b><div class="pair">${dish(golden(r, { seed: i }))}${dish(golden(r, { seed: i + 1, cut: 'rect' }))}${dish(golden(r, { seed: i + 2, cut: 'tri' }))}</div></div>`,
).join('');

// Lid options, for the record (owner: not in v1).
const LIDS: [string, string, string][] = [
  ['A · open toast (v1)', golden(recipe(1)), golden(recipe(4))],
  ['B · lid on every toast', lidded(recipe(1)), lidded(recipe(4))],
  ['C · lid only on sandwiches', golden(recipe(1)), lidded(recipe(4))],
];
$('lids').innerHTML = LIDS.map(([label, a, b]) => `<div class="opt"><b>${label}</b><div class="pair">${dish(a)}${dish(b)}</div></div>`).join('');

// Every sprite at 48 px tall, on the counter background.
$('all').innerHTML = SPRITE_NAMES.map((n) => cell(img(n, '', ''), n)).join('');
for (const id of ['toast', 'all']) $(id).style.backgroundImage = `url("${sprites['scene-counter']}")`;
