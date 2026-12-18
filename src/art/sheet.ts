// Sprite sheet for the owner's look review. Dev only: npm run dev, then /src/art/sheet.html.
import { SPRITE_NAMES, sprites, TOAST_BREAD, TOAST_CRUST, type SpriteName } from './index';

const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`sheet: #${id} missing`);
  return el;
};

const img = (name: SpriteName, style = '', cls = 'item'): string =>
  `<img class="${cls}" src="${sprites[name]}" alt="${name}" style="${style}">`;

type Extra = 'butter' | 'jam' | 'avocado' | 'cheese' | 'egg';
const TOP: Record<Extra, SpriteName> = { butter: 'spread-butter', jam: 'spread-jam', avocado: 'spread-avocado', cheese: 'cheese-melted', egg: 'topping-egg-ready' };

// The real toast stack: bread layers driven by --doneness, spread inside the crust, toppings above it.
function toast(doneness: number, ...extras: (Extra | 'lid')[]): string {
  const lid = extras.includes('lid');
  return stack(doneness, extras.filter((e): e is Extra => e !== 'lid'), lid ? stack(doneness, [], '', 'toast toast-lid') : '');
}

function stack(doneness: number, extras: Extra[], inside = '', cls = 'toast'): string {
  const layer = (n: SpriteName, cls: string): string => `<img class="${cls}" src="${sprites[n]}" alt="">`;
  const spreads = extras.filter((e) => TOP[e].startsWith('spread'));
  const tops = extras.filter((e) => !TOP[e].startsWith('spread'));
  return (
    `<div class="${cls}" style="--doneness:${doneness}">` +
    TOAST_BREAD.map(([cls, n]) => layer(n, cls)).join('') +
    spreads.map((e) => layer(TOP[e], '')).join('') +
    layer(TOAST_CRUST[1], TOAST_CRUST[0]) +
    tops.map((e) => layer(TOP[e], '')).join('') +
    inside +
    `</div>`
  );
}

const at = (left: number, top: number, h: number, extra = ''): string => `left:${left}cqw;top:${top}cqh;height:${h}cqh;${extra}`;

// Counter: wall + window, customer, then the bar in front of them, as the game layers it.
$('counter').innerHTML =
  img('scene-counter', '', 'fill') +
  img('customer-bunny-happy', '', 'cust') +
  img('scene-counter-bar', 'left:0;bottom:0;width:100%;height:44%;object-fit:cover;object-position:bottom') +
  `<div class="bubble">Golden and buttery, cut into two little triangles, please!</div>` +
  img('plate', at(48, 66, 26)) +
  `<div class="item" style="${at(52, 64, 20, 'width:20cqh')}">${toast(0.65, 'butter', 'cheese', 'egg')}</div>` +
  img('plate', at(68, 66, 26)) +
  img('book', at(2, 70, 24)) +
  img('ticket', at(88, 4, 22)) +
  [0, 1, 2, 3].map((i) => img('star', at(84 + i * 3.6, 28, 6))).join('');

// Kitchen: a squeezed run of the long counter so every station shows in one screen.
const kitchen = $('kitchen');
kitchen.style.background = `url("${sprites['kitchen-wall']}") left top / auto 100% repeat-x`;
kitchen.innerHTML =
  img('bin-bread', at(1, 14, 28)) +
  img('toaster-body', at(17, 12, 30)) +
  img('toaster-dial', at(25.7, 27.5, 9.5, 'transform:rotate(60deg)')) +
  img('toaster-lever', at(31.5, 18, 6)) +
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
  `<div class="item" style="${at(27.5, 56, 26, 'width:26cqh')}">${toast(0.4, 'jam')}</div>` +
  `<div class="item" style="${at(53.5, 56, 26, 'width:26cqh')}">${toast(0, 'avocado')}</div>` +
  img('egg-crispy', at(56, 52, 14)) +
    `<div class="item" style="${at(79.5, 56, 26, 'width:26cqh')}">${toast(1)}</div>`;

// Toast at each doneness, then each spread and topping.
const DONENESS = [['soft', 0], ['light', 0.4], ['golden', 0.65], ['extra', 0.85], ['burnt', 1]] as const;
const cell = (inner: string, label: string): string => `<div class="cell">${inner}<span>${label}</span></div>`;
$('toast').innerHTML =
  DONENESS.map(([label, d]) => cell(toast(d), label)).join('') +
  (['butter', 'jam', 'avocado', 'cheese', 'egg'] as const).map((e) => cell(toast(0.65, e), e)).join('');

// Lid options for the owner: open toast, a lid on everything, or a lid only on sandwich recipes.
const onPlate = (t: string): string => `<div class="dish">${img('plate', '', 'plate')}<div class="on">${t}</div></div>`;
const LIDS: [string, string, string][] = [
  ['A · open toast (now)', toast(0.65, 'jam'), toast(0.65, 'cheese', 'egg')],
  ['B · lid on every toast', toast(0.65, 'jam', 'lid'), toast(0.65, 'cheese', 'egg', 'lid')],
  ['C · lid only on sandwiches', toast(0.65, 'jam'), toast(0.65, 'cheese', 'egg', 'lid')],
];
$('lids').innerHTML = LIDS.map(([label, a, b]) => `<div class="opt"><b>${label}</b><div class="pair">${onPlate(a)}${onPlate(b)}</div></div>`).join('');

// Every sprite at 48 px tall, on the counter background.
$('all').innerHTML = SPRITE_NAMES.map((n) => cell(img(n, '', ''), n)).join('');
for (const id of ['toast', 'all']) $(id).style.backgroundImage = `url("${sprites['scene-counter']}")`;
