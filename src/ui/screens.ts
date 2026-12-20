import { frameReport } from './frameReport';
// The full-screen layers: start, recipe book, order ticket, reviews, and the end-of-day summary with the shop.
import { GOAL_BONUS, LEVELS, MIN_REVIEWS_FOR_REGULARS, RECIPES, REGULARS, recipe } from '../game/content';
import { planFor } from '../game/ramp';
import { newDay } from '../game/day';
import { plainLine } from '../game/orders';
import { forSale, buy, owns } from '../game/shop';
import { rating, ratingText } from '../game/reviews';
import type { Review } from '../game/types';
import { banner, breadColor, SPREAD_COLORS, TOP_COLORS, go, renderAll } from './render';
import { saveProgress, seenTips, persistTips } from './persist';
import { setScroll } from './stage';
import { buildKitchen } from './views';
import { customerSprite } from './sprites';
import { sfx, unlockAudio } from './sound';
import { $, currentDay, ui } from './state';

const money = (v: number): string => (v < 0 ? '−' : '') + '$' + Math.abs(v).toFixed(2);
const show = (id: string): void => void ($(id).style.display = 'grid');
const hide = (id: string): void => void ($(id).style.display = 'none');

function lockLandscape(): void {
  try {
    const r = document.documentElement.requestFullscreen?.();
    void r?.then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => undefined);
  } catch {
    /* fullscreen is optional */
  }
}

export function startDay(length: number): void {
  unlockAudio();
  lockLandscape();
  const day = newDay(ui.progress, { seed: Math.floor(Math.random() * 2 ** 32), length });
  ui.day = day;
  ui.view = 0;
  setScroll(0);
  ui.tool = null;
  hide('over');
  buildKitchen(day);
  go(0);
  renderAll();
  banner((day.plan.feature ? `New today: ${day.plan.feature}. ` : '') + `Today's goal: ${day.goal.text} (+$${GOAL_BONUS})` + (day.newRegular ? ` · New regular: ${REGULARS.find((g) => g.id === day.newRegular)?.name}!` : ''));
}

export function showStart(): void {
  const p = ui.progress;
  $('over').innerHTML = `
    <section class="welcome">
      <div class="menu">
        <h1>Good Toast,<br><span>Great Toast</span></h1>
        ${p.day ? `<p>Day ${p.day + 1} · $${p.bank.toFixed(2)} in the bank</p>` : ''}
        <button id="b5">Open the café <small>3 min</small></button>
        <button id="b1">Quick day <small>1 min</small></button>
      </div>
      <dialog id="guide">
        <h2>How to play</h2>
        <p><b>Take an order.</b> Tap “Huh?” for a plain explanation. Patience starts when you accept. The ticket and recipe book pause the clock.</p>
        <p><b>Toast.</b> Drag bread into a toaster, set the dial and pull the lever down. Listen for the ding. For soft bread, skip the toaster and drag straight to a plate spot.</p>
        <p><b>Top.</b> Tap a spread and rub it over every corner. Tap a topping, then the toast. Drag eggs to a pan and take them out when ready.</p>
        <p><b>Cut and serve.</b> Tap the knife and swipe straight or diagonally. Swipe the plate up, then drag it to the customer. The counter holds three plates.</p>
        <p><b>Grow your café.</b> Drag mistakes to the bottom edge. Ingredients cost money. Spend profits in the shop and check ★ for reviews and new regulars.</p>
        <p>Tips show up as you play.</p>
        <form method="dialog"><button type="button" id="resetTips">Reset tips</button><button>Got it</button></form>
      </dialog>
      <button id="help">How to play</button>
    </section>`;
  $('resetTips').onclick = () => {
    seenTips.clear();
    persistTips();
    $('resetTips').textContent = 'Tips reset';
  };
  $('help').onclick = () => ($('guide') as HTMLDialogElement).showModal();
  show('over');
  $('b5').onclick = () => startDay(180);
  $('b1').onclick = () => startDay(60);
}

const reviewList = (list: readonly Review[]): string =>
  list
    .map((r) => `<div class="rv"><div class="rvf"><img alt="" src="${customerSprite(r.animal, r.stars >= 4 ? 'happy' : r.stars >= 3 ? 'ok' : 'sad')}"></div><div><span class="st">${'★'.repeat(r.stars)}<i>${'★'.repeat(5 - r.stars)}</i></span> <small>Day ${r.day}${r.toasts > 1 ? ` · ${r.toasts} toasts` : ''}${r.weight > 1 ? ' · critic' : ''}</small><br>${r.text}</div></div>`)
    .join('');

export function showSummary(): void {
  saveProgress(ui.progress);
  const day = currentDay();
  const res = day.result;
  if (!res) return;
  const L = day.ledger;
  const p = ui.progress;
  const row = (a: string, b: string, bold = false): string => `<tr><td>${bold ? `<b>${a}</b>` : a}</td><td style="text-align:right">${bold ? `<b>${b}</b>` : b}</td></tr>`;
  const items = forSale(p);
  const tomorrow = planFor(p.day + 1, p).feature;
  $('coins').textContent = '$' + p.bank.toFixed(2);
  $('over').innerHTML = `<div class="in" style="max-width:150vh;max-height:94vh;display:flex;flex-direction:column;padding-top:1vh;padding-bottom:1vh"><h1 style="font-size:max(20px,6vh);margin:.4vh 0">Day ${day.number} done!</h1><div style="overflow:auto;flex:1"><div class="cols"><div><p style="margin:.4vh 0">${L.served} customers · ${L.plates} toasts · ${L.perfect} perfect</p><table>${row('Prices', money(L.prices))}${row('Tips', (L.tips < 0 ? '' : '+') + money(L.tips))}${row(`Special sales (${recipe(day.special).name})`, '+' + money(L.special))}${row('Ingredients', '−' + money(L.ingredients))}${row(`Goal: ${day.goal.text}`, res.goalMet ? '+' + money(res.bonus) : 'missed')}${row('Profit', money(res.profit), true)}${row('In the bank', money(p.bank), true)}</table><p style="margin:1vh 0 .4vh"><b style="color:#e0913a">${ratingText(rating(p.reviews))}</b> café rating · <button class="alt" id="rvopen" style="min-height:32px;padding:.3vh 1.6vh;margin:0">Read reviews</button></p></div>
 <div><b>Shop</b><div class="shop">${items.map((it) => `<div><span><b>${it.name}</b>${it.desc}</span><button data-buy="${it.id}" ${p.bank >= it.cost ? '' : 'disabled'}>Buy $${it.cost}</button></div>`).join('') || '<div>Everything bought!</div>'}</div></div></div></div>
 ${tomorrow ? `<small>Tomorrow · ${tomorrow}</small>` : ''}<div><button id="b5">Next day (3 min)</button><button class="alt" id="b1">Quick 1-min day</button></div></div>`;
  if (frameReport) {
    const report = document.createElement('small');
    report.id = 'frameReport';
    report.textContent = frameReport.summary();
    $('over').querySelector('h1')!.after(report);
  }
  show('over');
  document.querySelectorAll<HTMLElement>('[data-buy]').forEach((b) => (b.onclick = () => (buy(p, b.dataset.buy ?? '') ? showSummary() : undefined)));
  $('rvopen').onclick = openReviews;
  $('b5').onclick = () => startDay(180);
  $('b1').onclick = () => startDay(60);
}

export function openBook(): void {
  const p = ui.progress;
  const sw = (c: string): string => `<span class="sw" style="background:${c}"></span>`;
  const open = (r: (typeof RECIPES)[number]): boolean => !r.unlock || owns(p, r.id);
  $('book').innerHTML = `<div class="in"><h2>Recipe book <span style="font-size:.6em;font-weight:500;opacity:.7">· time is paused</span></h2><table>${RECIPES.map((r) => `<tr style="${open(r) ? '' : 'opacity:.4'}"><td><b>${r.name}</b>${ui.day?.special === r.id ? ' <span class="star">★ today’s special +50%</span>' : ''}</td><td>${r.spreads.map((s) => sw(SPREAD_COLORS[s]) + s).join(' ') || 'no spread'}</td><td>${r.tops.map((t) => sw(t === 'egg' ? '#fffdf5' : TOP_COLORS[t]) + (t === 'egg' ? 'fried egg' : t)).join(' ') || 'no topping'}</td><td>${open(r) ? '$' + r.price : 'locked'}</td></tr>`).join('')}</table>
 <table style="margin-top:1vh"><tr>${LEVELS.map((L) => `<td>${sw(breadColor(L.target))}${L.plain}</td>`).join('')}</tr><tr><td colspan="4">Eggs: drag one into the pan, take it out when it says ready · untoasted: drag bread straight onto a plate · toasted: set the dial, lever down, it pops by itself · Straight swipe = rectangles · diagonal swipe = triangles · spread every corner</td></tr></table>
 <button id="bookx">Back to work</button></div>`;
  show('book');
  $('bookx').onclick = () => hide('book');
}

export function openTicket(): void {
  const c = ui.day?.customer;
  if (!c || c.state !== 'waiting') return;
  $('tk').innerHTML = `<div class="in" style="max-width:84vh;text-align:left"><h2>Order</h2><p style="font-size:max(14px,4vh);margin:.6vh 0">“${c.words}”</p>${c.askedHuh ? `<p style="opacity:.7;margin:.6vh 0">You: Huh?</p><p style="font-size:max(14px,4vh);font-weight:700;margin:.6vh 0">“${plainLine(c.items)}”</p>` : ''}<button id="tkx">Got it</button></div>`;
  show('tk');
  $('tkx').onclick = () => hide('tk');
}

export function openReviews(): void {
  const p = ui.progress;
  const day = ui.day;
  const all = day ? [...[...day.reviews].reverse(), ...p.reviews] : p.reviews;
  const r = rating(all);
  const next = REGULARS.find((g) => !p.regulars.includes(g.id));
  const met = REGULARS.filter((g) => p.regulars.includes(g.id));
  $('rv').innerHTML = `<div class="in" style="max-width:120vh;text-align:left;max-height:94vh;display:flex;flex-direction:column"><h2 style="margin:.4vh 0">Reviews <span style="color:#e0913a">${ratingText(r)}</span> <span style="font-size:.55em;font-weight:500;opacity:.7">last 20 of ${all.length}${day && !day.over ? ' · time is paused' : ''}</span></h2>
 <p style="margin:.2vh 0 1vh">${next ? `Reach ★ ${next.need} (with ${MIN_REVIEWS_FOR_REGULARS}+ reviews) to meet a new regular: <b>${next.name}</b>, ${next.desc}.` : 'Every regular has found your café!'}${met.length ? ` Regulars: ${met.map((g) => g.name).join(', ')}.` : ''}</p>
 <div style="overflow:auto;flex:1">${reviewList(all) || '<p>No reviews yet. Serve a customer!</p>'}</div><button id="rvx">Back</button></div>`;
  show('rv');
  $('rvx').onclick = () => hide('rv');
}
