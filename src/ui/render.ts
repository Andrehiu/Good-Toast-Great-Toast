// Drawing the game: counter, kitchen counter, plates, top bar. Everything reads the Day and rebuilds the bits that changed.
import { LEVELS } from '../game/content';
import { moodOf, patience } from '../game/day';
import { eggStage, eggWord } from '../game/pan';
import { rating, ratingText } from '../game/reviews';
import { brushOf, stocked } from '../game/shop';
import type { Plate } from '../game/types';
import { bg, customerSprite, eggSprite, mask, sprite } from './sprites';
import { $, currentDay, ui, vh } from './state';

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

// kitchen layout, in vh from the left end of the long counter
const TOASTERS = [44, 86];
const CARTON = 132;
const STOVE = 162;
const TUB_X = { butter: 216, jam: 248, avocado: 280, cheese: 312 } as const;
const KNIFE = 350;
const SLOTS = [12, 76, 140, 204, 268, 332];
export const KW = 388;

const faceFor = (d: number): 'happy' | 'ok' | 'sad' => (d >= 92 ? 'sad' : d >= 30 && d < 72 ? 'happy' : 'ok');

/** A slice: tinted bread shape, an optional spread canvas under the same cut-out, the crust and a face. */
export function breadHTML(d: number, id = '', attrs = ''): string {
  return `<div class="bread" ${attrs}><div class="bshape" style="background:${breadColor(d)};${mask('bread-shape')}"></div>${id ? `<canvas data-cv="${id}" style="${mask('bread-shape')}"></canvas>` : ''}<img class="crust" alt="" src="${sprite('bread-crust')}"><img class="face" alt="" src="${sprite(`face-${faceFor(d)}`)}"></div>`;
}

export function tintBread(el: HTMLElement, d: number): void {
  const s = el.querySelector<HTMLElement>('.bshape');
  if (s) s.style.background = breadColor(d);
}

export function setScroll(x: number): void {
  ui.scroll = Math.max(0, Math.min(KW * vh() - innerWidth, x));
  $('kworld').style.transform = `translateX(${-ui.scroll}px)`;
}

export function go(v: 0 | 1): void {
  ui.view = v;
  if (v) $('toKitchen').classList.remove('dot');
  $('screens').style.transform = `translateX(${-v * 100}vw)`;
  $('toCounter').style.display = v ? 'grid' : 'none';
  $('phone').style.display = v ? 'grid' : 'none';
  renderHint();
}

export function buildKitchen(): void {
  const p = ui.progress;
  const tubs = Object.entries(TUB_X)
    .map(([n, x]) => {
      const name = n as keyof typeof TUB_X;
      const ok = stocked(p, name);
      const kind = name === 'cheese' ? 'top' : 'spread';
      const art = name === 'cheese' ? 'cheese' : (`tub-${name}` as 'tub-butter');
      return `<div class="it tub ${ok ? '' : 'locked'} ${name === 'cheese' ? 'cheese' : ''}" ${ok ? `data-tool="${kind}"` : ''} data-name="${n}" style="left:${x}vh;${bg(art)}"><span>${n}</span></div>`;
    })
    .join('');
  const toasters = TOASTERS.map(
    (x, i) =>
      `<div class="it toaster" data-drop="bread" data-tid="${i}" style="left:${x}vh;${bg('toaster-body')}"><div id="tslot${i}"></div><div class="lever" data-lever="${i}"><img alt="" src="${sprite('toaster-lever')}"></div><div class="dial" data-dial="${i}"><img alt="" src="${sprite('toaster-dial')}"><span class="lab"></span></div><div class="cap">Dial · lever ↓</div></div>`,
  ).join('');
  $('kworld').innerHTML =
    `<div class="it bin" data-src="bread" style="${bg('bin-bread')}"><div class="cap">Bread</div></div>` +
    toasters +
    `<div class="it carton" data-src="egg" style="left:${CARTON}vh;${bg('carton')}"><div class="cap">Eggs</div></div><div class="it stove" style="left:${STOVE}vh;${bg('stove')}" id="stove"></div>` +
    tubs +
    `<div class="it knives" data-tool="knife" data-name="knife" style="left:${KNIFE}vh;${bg('knife')}"><div class="cap">Knife</div></div>` +
    SLOTS.map((x, i) => `<div class="slotbox" data-drop="toast plate bread panegg" data-slot="${i}" style="left:${x}vh"></div>`).join('');
  setScroll(ui.scroll);
}

function plateHTML(p: Plate, id: string): string {
  const tops = p.tops
    .map((t, k) =>
      t === 'egg'
        ? `<div class="top egg" style="width:62%;height:62%;left:19%;top:16%;border-radius:0"><img alt="" src="${eggSprite(eggStage(p.egg ?? 0))}"></div>`
        : `<div class="top" style="width:52%;height:26%;left:${18 + k * 20}%;top:${22 + k * 28}%;background:${TOP_COLORS[t]}"></div>`,
    )
    .join('');
  const cut = p.cut
    ? `<svg class="cutline" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${p.cut === 'tri' ? 'M8 8 92 92' : 'M50 4v92'}" stroke="#4a2f22" stroke-width="2.5" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/></svg>`
    : '';
  return `<div class="plate" data-pid="${id}" style="${bg('plate')}"><div class="toast">${breadHTML(p.doneness, id)}${tops}${cut}</div></div>`;
}

export function drawSpread(cv: HTMLCanvasElement | null, p: Plate): void {
  if (!cv) return;
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  const dpr = devicePixelRatio || 1;
  if (!w) return;
  if (cv.width !== Math.round(w * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const x = cv.getContext('2d');
  if (!x) return;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, w, h);
  x.lineCap = x.lineJoin = 'round';
  x.globalAlpha = 0.92;
  x.lineWidth = brushOf(ui.progress) * 2 * w;
  for (const layer of p.spreads) {
    x.strokeStyle = SPREAD_COLORS[layer.kind];
    for (const seg of ui.strokes.get(layer) ?? []) {
      x.beginPath();
      x.moveTo(seg[0]![0] * w, seg[0]![1] * h);
      if (seg.length === 1) x.lineTo(seg[0]![0] * w + 0.1, seg[0]![1] * h);
      for (const [a, b] of seg.slice(1)) x.lineTo(a * w, b * h);
      x.stroke();
    }
  }
}

export function renderSlots(): void {
  const day = currentDay();
  day.slots.forEach((p, i) => {
    const el = document.querySelector<HTMLElement>(`[data-slot="${i}"]`);
    if (!el) return;
    el.innerHTML = p ? plateHTML(p, String(i)) : '';
    if (p) drawSpread(el.querySelector('canvas'), p);
  });
}

export function renderPans(): void {
  const el = document.getElementById('stove');
  if (!el || !ui.day) return;
  el.innerHTML = [0, 1]
    .map((i) => {
      const pn = ui.day!.pans[i];
      if (!pn) return `<div class="pan locked" style="left:${i ? 72.5 : 27.5}%"><img alt="" src="${sprite('pan')}"><span class="pcap">in the shop</span></div>`;
      const egg = pn.egg !== null ? `<div class="egg" data-src="panegg" data-pan="${i}"><img alt="" src="${eggSprite(eggStage(pn.egg))}"></div>` : '';
      return `<div class="pan" data-drop="egg" data-pan="${i}" style="left:${i ? 72.5 : 27.5}%"><img alt="" class="panimg" src="${sprite('pan')}">${egg}<span class="pcap">${pn.egg !== null ? eggWord(pn.egg) : 'drop an egg'}</span></div>`;
    })
    .join('');
}

const DIAL_ANGLE = { 1: -60, 2: 0, 3: 60 } as const;

export function renderToasters(): void {
  const day = currentDay();
  day.toasters.forEach((t, i) => {
    $('tslot' + i).innerHTML =
      t.bread === null ? '' : breadHTML(t.bread, '', `id="tb${i}" ${t.on ? '' : `data-src="toast" data-tid="${i}"`} style="position:absolute;z-index:-1;left:10vh;top:${t.on ? '-3.5vh' : '-9vh'};width:18vh;height:17vh;transition:top .18s"`);
    document.querySelector(`[data-lever="${i}"]`)?.classList.toggle('down', t.on);
    const dial = document.querySelector<HTMLElement>(`[data-dial="${i}"]`);
    if (dial) {
      dial.querySelector<HTMLElement>('img')!.style.transform = `rotate(${DIAL_ANGLE[t.dial]}deg)`;
      dial.querySelector('.lab')!.textContent = LEVELS[t.dial]!.name;
    }
  });
}

export function renderTools(): void {
  document.querySelectorAll<HTMLElement>('[data-tool]').forEach((el) => el.classList.toggle('sel', !!ui.tool && (ui.tool.kind === 'knife' ? 'knife' : ui.tool.name) === el.dataset.name));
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
    ? 'Drag the counter to look around · swipe a plate up to serve'
    : T.kind === 'spread' ? `Rub the toast to spread ${T.name} · tap the counter to put it down`
    : T.kind === 'top' ? `Tap the toast to add ${T.name}`
    : 'Swipe across the toast: straight = rectangles, diagonal = triangles';
}

export function renderCustomerFace(): void {
  const day = currentDay();
  const c = day.customer;
  const img = $('cust').querySelector('img');
  if (c && img) img.src = customerSprite(c.animal, moodOf(patience(day)));
}

export function renderCounter(): void {
  const day = currentDay();
  const c = day.customer;
  const mood = c ? (c.state === 'leaving' ? (c.reaction ?? 'ok') : moodOf(patience(day))) : 'happy';
  $('cust').innerHTML = c ? `<img alt="" src="${customerSprite(c.animal, mood)}">` : '';
  $('cust').classList.toggle('away', !c);
  const say = $('say');
  const show = !!c && (c.state === 'talking' || c.state === 'leaving');
  say.style.display = show ? 'block' : 'none';
  if (show) {
    say.textContent = c.line;
    say.className = c.line.length > 150 ? 'long' : c.line.length > 90 ? 'mid' : '';
  }
  $('replies').innerHTML = c && c.state === 'talking' ? `<button class="yes" data-reply="ok">Coming right up!</button>${c.askedHuh ? '' : '<button data-reply="huh">Huh?</button>'}` : '';
  const tr = day.tray;
  $('landing').classList.toggle('full', tr.length > 0);
  $('landing').innerHTML = tr.length ? tr.map((p, k) => `<div class="lp" data-src="landed" data-li="${k}">${plateHTML(p, 'L' + k)}</div>`).join('') : 'Plates you send up<br>land here';
  tr.forEach((p, k) => drawSpread($('landing').querySelector<HTMLCanvasElement>(`[data-cv="L${k}"]`), p));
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
  const purse = ui.progress.bank + (day.result ? 0 : L.prices + L.tips - L.ingredients);
  $('coins').textContent = (purse < 0 ? '−$' : '$') + Math.abs(purse).toFixed(2);
  $('stars').textContent = ratingText(liveRating());
  $('ticket').classList.toggle('on', !!c && c.state === 'waiting');
}

export function renderAll(): void {
  renderCounter();
  renderPans();
  renderToasters();
  renderSlots();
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
