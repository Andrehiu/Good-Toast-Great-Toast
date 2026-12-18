// Sprite sheet for the owner's look review. Dev only: npm run dev, then /src/art/sheet.html.
import { SPRITE_NAMES, sprites, type SpriteName } from './index';

const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`sheet: #${id} missing`);
  return el;
};

const img = (name: SpriteName, style = '', cls = 'item'): string =>
  `<img class="${cls}" src="${sprites[name]}" alt="${name}" style="${style}">`;

// bread-shape is fill="currentColor"; as an <img> it can't inherit colour, so tint it with a CSS mask instead.
const maskStyle = (name: SpriteName, color: string): string =>
  `background:${color};-webkit-mask:url(&quot;${sprites[name]}&quot;) center/contain no-repeat;mask:url(&quot;${sprites[name]}&quot;) center/contain no-repeat`;

function toast(color: string, mood: 'happy' | 'ok' | 'sad', spread?: string): string {
  const paint = spread
    ? `<div style="${maskStyle('bread-shape', spread)};inset:14% 14% 12% 14%;width:auto;height:auto;opacity:.92"></div>`
    : '';
  return `<div class="toast"><div style="${maskStyle('bread-shape', color)}"></div>${paint}<img src="${sprites['bread-crust']}" alt=""><img class="face" src="${sprites[`face-${mood}`]}" alt=""></div>`;
}

const css = (v: string): string => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const at = (left: number, top: number, h: number, extra = ''): string => `left:${left}cqw;top:${top}cqh;height:${h}cqh;${extra}`;

// Counter: wall + window, customer, then the bar in front of them, as the game layers it.
$('counter').innerHTML =
  img('scene-counter', '', 'fill') +
  img('customer-bunny-happy', '', 'cust') +
  img('scene-counter-bar', 'left:0;bottom:0;width:100%;height:44%;object-fit:cover;object-position:bottom') +
  `<div class="bubble">Golden and buttery, cut into two little triangles, please!</div>` +
  img('plate', at(48, 66, 26)) +
  `<div class="item" style="${at(52, 64, 20, 'width:20cqh')}">${toast(css('--bread-golden'), 'happy', css('--spread-butter'))}</div>` +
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
  `<div class="item" style="${at(27.5, 56, 26, 'width:26cqh')}">${toast(css('--bread-light'), 'ok', css('--spread-jam'))}</div>` +
  `<div class="item" style="${at(53.5, 56, 26, 'width:26cqh')}">${toast(css('--bread-soft'), 'happy')}</div>` +
  img('egg-crispy', at(56, 52, 14)) +
    `<div class="item" style="${at(79.5, 56, 26, 'width:26cqh')}">${toast(css('--bread-burnt'), 'sad')}</div>`;

// Toast at each doneness, then each spread.
const DONENESS = [['soft', 'ok'], ['light', 'happy'], ['golden', 'happy'], ['extra', 'ok'], ['burnt', 'sad']] as const;
const cell = (inner: string, label: string): string => `<div class="cell">${inner}<span>${label}</span></div>`;
$('toast').innerHTML =
  DONENESS.map(([d, m]) => cell(toast(css(`--bread-${d}`), m), d)).join('') +
  (['butter', 'jam', 'avocado'] as const).map((s) => cell(toast(css('--bread-golden'), 'happy', css(`--spread-${s}`)), s)).join('');

// Every sprite at 48 px tall, on the counter background.
$('all').innerHTML = SPRITE_NAMES.map((n) => cell(img(n, '', ''), n)).join('');
for (const id of ['toast', 'all']) $(id).style.backgroundImage = `url("${sprites['scene-counter']}")`;
