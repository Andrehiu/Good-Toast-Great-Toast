import { frameReport } from './frameReport';
import './summary.css';
import '../art/guide.css';
// The full-screen layers: start, recipe book, order ticket, reviews, and the end-of-day summary with the shop.
import { GOAL_BONUS, LEVELS, MIN_REVIEWS_FOR_REGULARS, RECIPES, REGULARS, recipe } from '../game/content';
import { planFor } from '../game/ramp';
import { newDay } from '../game/day';
import { plainLine } from '../game/orders';
import { forSale, buy, owns } from '../game/shop';
import { rating, ratingText } from '../game/reviews';
import type { Customer, Review } from '../game/types';
import { banner, breadColor, SPREAD_COLORS, TOP_COLORS, renderAll } from './render';
import { saveProgress, seenTips, persistTips } from './persist';
import { buildKitchen } from './views';
import { customerSprite, sprite } from './sprites';
import { sfx, unlockAudio, getEffectsLevel, setEffectsLevel } from './sound';
import { streak } from './pitch';
import { hapticsOn, setHapticsOn } from './haptics';
import { $, currentDay, ui } from './state';

const money = (v: number): string => (v < 0 ? '−' : '') + '$' + Math.abs(v).toFixed(2);
const show = (id: string): void => void ($(id).style.display = 'grid');
const hide = (id: string): void => void ($(id).style.display = 'none');

const guideCards = [
  ['Order', 'ticket', 'Tap “Huh?” for details, then accept the order.'],
  ['Toast', 'toaster-body', 'Load bread, set the dial, and pull the lever.'],
  ['Top', 'tub-jam', 'Rub on spreads, drag eggs, grate cheese up and down.'],
  ['Serve', 'plate', 'Cut if asked. Drag the plate to the customer.'],
] as const;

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
  streak.reset();
  lockLandscape();
  const day = newDay(ui.progress, { seed: Math.floor(Math.random() * 2 ** 32), length });
  ui.day = day;
  ui.tool = null;
  hide('over');
  buildKitchen(day);
  $('hatch').hidden = false;
  $('phone').style.display = 'grid';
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
      <dialog id="guide" aria-labelledby="guide-title">
        <h2 id="guide-title">How to play</h2>
        <div class="guide-cards" id="guide-cards" role="region" aria-label="How-to cards" tabindex="0">
          ${guideCards.map(([title, art, instruction]) => `
            <article class="guide-card">
              <img src="${sprite(art)}" alt="">
              <div><h3>${title}</h3><p>${instruction}</p></div>
            </article>
          `).join('')}
        </div>
        <form method="dialog" class="guide-actions">
          <button type="button" id="guide-back" class="alt" aria-controls="guide-cards">Back</button>
          <button type="button" id="guide-next" class="alt" aria-controls="guide-cards">Next</button>
          <button autofocus>Got it</button>
        </form>
      </dialog>
      <dialog id="start-settings" class="start-dialog" aria-labelledby="settings-title">
        <h2 id="settings-title">Settings</h2>
        <label class="setting">Effects volume <input id="effects-volume" type="range" min="0" max="100" step="5" aria-label="Effects volume"></label>
        <label class="setting">Vibration (Android only) <input id="haptics-on" type="checkbox"></label>
        <p id="reset-tips-status" role="status"></p>
        <form method="dialog">
          <button type="button" id="resetTips" class="alt">Reset tips</button>
          <button autofocus>Done</button>
        </form>
      </dialog>
      <dialog id="reset-tips-confirm" class="start-dialog" aria-labelledby="confirm-tips-title" aria-describedby="confirm-tips-message">
        <h2 id="confirm-tips-title">Reset tips?</h2>
        <p id="confirm-tips-message">Tips you’ve already seen will show up again as you play.</p>
        <form method="dialog">
          <button class="alt" autofocus>Cancel</button>
          <button id="confirm-reset-tips">Reset tips</button>
        </form>
      </dialog>
      <button id="help">How to play</button>
      <button id="settings">Settings</button>
    </section>`;
  const guide = $('guide') as HTMLDialogElement;
  const cards = $('guide-cards');
  const back = $('guide-back') as HTMLButtonElement;
  const next = $('guide-next') as HTMLButtonElement;
  const cardIndex = (): number => Math.round(cards.scrollLeft / cards.clientWidth);
  const syncButtons = (): void => {
    back.disabled = cardIndex() === 0;
    next.disabled = cardIndex() === guideCards.length - 1;
  };
  const moveCard = (direction: number): void => {
    cards.scrollLeft = (cardIndex() + direction) * cards.clientWidth;
  };
  cards.onscroll = syncButtons;
  back.onclick = () => moveCard(-1);
  next.onclick = () => moveCard(1);
  $('help').onclick = () => {
    guide.showModal();
    cards.scrollLeft = 0;
    syncButtons();
  };

  const settings = $('start-settings') as HTMLDialogElement;
  const confirmReset = $('reset-tips-confirm') as HTMLDialogElement;
  const volume = $('effects-volume') as HTMLInputElement;
  const haptics = $('haptics-on') as HTMLInputElement;
  volume.oninput = () => {
    unlockAudio();
    setEffectsLevel(Number(volume.value) / 100);
    sfx('tick', { jitter: 0 });
  };
  haptics.onchange = () => setHapticsOn(haptics.checked);
  $('settings').onclick = () => {
    volume.value = String(Math.round(getEffectsLevel() * 100));
    haptics.checked = hapticsOn();
    $('reset-tips-status').textContent = '';
    settings.showModal();
  };
  $('resetTips').onclick = () => confirmReset.showModal();
  $('confirm-reset-tips').onclick = () => {
    seenTips.clear();
    persistTips();
    $('reset-tips-status').textContent = 'Tips reset';
  };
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
  const ledger = day.ledger;
  const p = ui.progress;
  const over = $('over');
  const row = (label: string, value: string): string => `<tr><td>${label}</td><td>${value}</td></tr>`;
  const cafeRating = rating(p.reviews);
  const tomorrow = planFor(p.day + 1, p).feature;
  $('coins').textContent = money(p.bank);
  over.innerHTML = `
    <section class="in summary" aria-labelledby="summary-title">
      <h1 id="summary-title">Day ${day.number} done!</h1>
      ${frameReport ? `<small id="frameReport">${frameReport.summary()}</small>` : ''}
      <div class="summary-scroll" id="summary-result">
        <div class="summary-results">
          <div class="summary-highlight">
            <p class="summary-stars">${ratingText(cafeRating)} <span>café rating</span></p>
            <div class="summary-profit" role="group" aria-label="Profit ${money(res.profit)}">
              <span aria-hidden="true">Profit</span>
              <strong id="summary-profit" aria-hidden="true">${money(res.profit)}</strong>
            </div>
            <p class="summary-goal">
              <strong>${res.goalMet ? `Goal reached · +${money(res.bonus)}` : 'Goal missed'}</strong>
              <span>${day.goal.text}</span>
            </p>
          </div>
          <div class="summary-ledger">
            <p>${ledger.served} customers · ${ledger.plates} toasts · ${ledger.perfect} perfect</p>
            <table aria-label="Sales and expenses">
              ${row('Prices', money(ledger.prices))}
              ${row('Tips', (ledger.tips < 0 ? '' : '+') + money(ledger.tips))}
              ${row(`Special sales (${recipe(day.special).name})`, '+' + money(ledger.special))}
              ${row('Ingredients', '−' + money(ledger.ingredients))}
            </table>
            <p><strong>In the bank · ${money(p.bank)}</strong></p>
          </div>
        </div>
      </div>
      <div class="summary-actions" id="summary-result-actions">
        <button class="alt" id="rvopen">Read reviews</button>
        <button class="summary-primary" id="summary-continue">Continue</button>
      </div>
      <div class="summary-scroll" id="summary-shop" hidden>
        <div class="summary-shop-heading">
          <h2 tabindex="-1" id="summary-shop-title">Shop</h2>
          <strong id="summary-bank"></strong>
        </div>
        <div class="shop" id="summary-items"></div>
      </div>
      <footer id="summary-next" hidden>
        ${tomorrow ? `<small>Tomorrow · ${tomorrow}</small>` : ''}
        <div class="summary-actions">
          <button class="alt" id="b1">Quick 1-min day</button>
          <button id="b5">Next day (3 min)</button>
        </div>
      </footer>
    </section>`;

  const refreshShop = (): void => {
    $('summary-bank').textContent = `In the bank · ${money(p.bank)}`;
    const items = $('summary-items');
    items.innerHTML = forSale(p).map((item) => `
      <div><span><b>${item.name}</b>${item.desc}</span>
      <button data-buy="${item.id}" ${p.bank >= item.cost ? '' : 'disabled'}>Buy $${item.cost}</button></div>
    `).join('') || '<div>Everything bought!</div>';
    items.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((button) => {
      button.onclick = () => {
        if (!buy(p, button.dataset.buy ?? '')) return;
        saveProgress(p);
        $('coins').textContent = money(p.bank);
        refreshShop();
        $('summary-shop-title').focus({ preventScroll: true });
      };
    });
  };

  $('summary-continue').onclick = () => {
    refreshShop();
    $('summary-result').hidden = true;
    $('summary-result-actions').hidden = true;
    $('summary-shop').hidden = false;
    $('summary-next').hidden = false;
    $('summary-shop-title').focus();
  };
  $('rvopen').onclick = openReviews;
  $('b5').onclick = () => startDay(180);
  $('b1').onclick = () => startDay(60);
  show('over');

  if (res.profit !== 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const profit = $('summary-profit');
    const started = performance.now();
    profit.textContent = money(0);
    const animate = (now: number): void => {
      if (!profit.isConnected || $('summary-result').hidden) return;
      const elapsed = Math.min(1, (now - started) / 700);
      profit.textContent = money(res.profit * (1 - (1 - elapsed) ** 3));
      if (elapsed < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }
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

export function openTicket(c: Customer | null | undefined = ui.day?.customer): void {
  if (!c || c.state === 'leaving') return;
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
