// The DOM side of the game: top bar, speech bubble, replies, hints, floating text. The play area itself is drawn by views.ts.
import { patience } from '../game/day';
import { rating, ratingText } from '../game/reviews';
import { renderCounter } from './hatch';
export { renderCounter } from './hatch';
import { $, currentDay, ui, viewW } from './state';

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

export function renderTools(): void {
  renderHint();
}

export function renderHint(): void {
  const h = $('hint');
  const T = ui.tool;
  if (!ui.day) {
    h.style.display = 'none';
    return;
  }
  h.style.display = 'block';
  h.textContent = !T
    ? 'Load one or two slices, then pull the lever · drag a plate to a customer'
    : T.kind === 'spread' ? `Rub the toast to spread ${T.name} · tap the counter to put it down`
    : T.kind === 'top' ? `Tap the toast to add ${T.name}`
    : 'Swipe across the toast: straight = rectangles, diagonal = triangles';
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
  const coins = $('coins');
  if (day.result) {
    const bank = ui.progress.bank;
    coins.textContent = (bank < 0 ? '−$' : '$') + Math.abs(bank).toFixed(2);
  } else {
    const { prices, tips, special, ingredients } = day.ledger;
    if (!coins.firstElementChild) {
      coins.innerHTML = '<span id="earnings" aria-label="Today’s earnings"></span><span id="ingredient-cost" hidden style="margin-inline-start:.7em;padding:.15em .55em;border-radius:99px;background:#fff4e8;color:#4a2f22"></span>';
    }
    $('earnings').textContent = '$' + Math.max(0, prices + tips + special).toFixed(2);
    const cost = $('ingredient-cost');
    cost.hidden = ingredients === 0;
    if (ingredients > 0) cost.textContent = `Ingredients −$${ingredients.toFixed(2)}`;
  }
  $('stars').textContent = ratingText(liveRating());
  $('ticket').classList.toggle('on', !!c && c.state === 'waiting');
}

export function renderAll(): void {
  renderCounter();
  renderTools();
  renderHud();
}

/** Floating text. With `within`, it sits still and fully inside that box (CSS px) instead of drifting up from x, y. */
export function float(x: number, y: number, text: string, bad = false, within?: { x: number; y: number; width: number; height: number }): void {
  const f = document.createElement('div');
  const payout = text.includes('+$');
  f.className = 'float' + (bad ? ' bad' : '') + (payout ? ' gt-pill' : '');
  f.textContent = text;
  f.style.left = Math.max(90, Math.min(viewW() - 90, x)) + 'px';
  // A payout starts at the plate tray and floats up, so it never sits on the customers' faces at the top.
  f.style.top = (payout ? innerHeight * 0.66 : y) + 'px';
  if (within) f.classList.add('still');
  document.body.appendChild(f);
  if (within) {
    const r = f.getBoundingClientRect();
    const cx = Math.max(within.x + r.width / 2, Math.min(within.x + within.width - r.width / 2, within.x + within.width / 2));
    f.style.left = cx + 'px';
    f.style.top = Math.max(within.y, Math.min(within.y + within.height - r.height, within.y + (within.height - r.height) / 2)) + 'px';
  }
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
