// The DOM side of the game: top bar, speech bubble, replies, hints, floating text. The play area itself is drawn by views.ts.
import { patience } from '../game/day';
import { rating, ratingText } from '../game/reviews';
import { camTo } from './stage';
import { $, currentDay, ui } from './state';

const STOPS: [number, number[]][] = [[0, [248, 232, 196]], [40, [236, 186, 110]], [65, [196, 128, 62]], [85, [110, 64, 30]], [100, [40, 26, 18]]];
/** Bread colour by doneness. */
export function breadColor(d: number): string {
  const x = Math.max(0, Math.min(100, d));
  for (let i = 1; i < STOPS.length; i++) {
    const [a, ca] = STOPS[i - 1]!;
    const [b, cb] = STOPS[i]!;
    if (x <= b) {
      const t = (x - a) / (b - a);
      return `rgb(${ca.map((c, j) => Math.round(c + (cb[j]! - c) * t)).join(',')})`;
    }
  }
  return 'rgb(40,26,18)';
}

export const SPREAD_COLORS = { butter: '#fff0a0', jam: '#ff6f8f', avocado: '#9fd36b' } as const;
export const TOP_COLORS = { cheese: '#ffd25e' } as const;

export function go(v: 0 | 1): void {
  camTo(v);
  if (v) $('toKitchen').classList.remove('dot');
  $('toCounter').style.display = v ? 'grid' : 'none';
  $('phone').style.display = v ? 'grid' : 'none';
  renderHint();
}

export function renderTools(): void {
  renderHint();
}

export function renderHint(): void {
  const h = $('hint');
  const T = ui.tool;
  if (!ui.day || !ui.view) {
    h.style.display = 'none';
    return;
  }
  h.style.display = 'block';
  h.textContent = !T
    ? 'Load one or two slices, then pull the lever · swipe a plate up to serve'
    : T.kind === 'spread' ? `Rub the toast to spread ${T.name} · tap the counter to put it down`
    : T.kind === 'top' ? `Tap the toast to add ${T.name}`
    : 'Swipe across the toast: straight = rectangles, diagonal = triangles';
}

/** The speech bubble, replies and "n of m served": the parts of the counter that are DOM. */
export function renderCounter(): void {
  const day = currentDay();
  const c = day.customer;
  const say = $('say');
  const show = !!c && (c.state === 'talking' || c.state === 'leaving');
  say.style.display = show ? 'block' : 'none';
  if (show) {
    say.textContent = c.line;
    say.className = c.line.length > 150 ? 'long' : c.line.length > 90 ? 'mid' : '';
  }
  $('replies').innerHTML = c && c.state === 'talking' ? `<button class="yes" data-reply="ok">Coming right up!</button>${c.askedHuh ? '' : '<button data-reply="huh">Huh?</button>'}` : '';
  const left = c && c.items.length > 1 && c.state === 'waiting' ? `${c.items.filter((x) => x.done).length} of ${c.items.length} served` : '';
  $('custleft').textContent = left;
  $('custleft').style.display = left ? 'block' : 'none';
}

export const liveRating = (): number | null => {
  const day = currentDay();
  return rating([...[...day.reviews].reverse(), ...ui.progress.reviews]);
};

export function renderHud(): void {
  const day = currentDay();
  const m = 480 + Math.min(1, day.t / day.length) * 720;
  const hh = Math.floor(m / 60);
  const mm = Math.floor((m % 60) / 15) * 15;
  $('clock').innerHTML = day.t >= day.length ? `Day ${day.number} · <b>Closed</b>` : `Day ${day.number} · ${((hh - 1) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
  const c = day.customer;
  const f = patience(day);
  $('happy').textContent = c && c.since !== null ? `${f > 0.5 ? '☺' : f > 0.2 ? '😐' : '☹'} ${Math.round(f * 100)}%` : '☺ –';
  const L = day.ledger;
  const purse = ui.progress.bank + (day.result ? 0 : L.prices + L.tips + L.special - L.ingredients);
  $('coins').textContent = (purse < 0 ? '−$' : '$') + Math.abs(purse).toFixed(2);
  $('stars').textContent = ratingText(liveRating());
  $('ticket').classList.toggle('on', !!c && c.state === 'waiting');
}

export function renderAll(): void {
  renderCounter();
  renderTools();
  renderHud();
}

export function float(x: number, y: number, text: string, bad = false): void {
  const f = document.createElement('div');
  f.className = 'float' + (bad ? ' bad' : '');
  f.textContent = text;
  f.style.left = Math.max(90, Math.min(innerWidth - 90, x)) + 'px';
  f.style.top = y + 'px';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1100);
}

let bannerTimer = 0;
export function banner(text: string): void {
  const b = $('banner');
  b.textContent = text;
  b.style.display = 'block';
  clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => (b.style.display = 'none'), 3500);
}
