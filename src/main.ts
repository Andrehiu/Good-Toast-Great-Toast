import './style.css';
import { tickDay } from './game/day';
import { bindInput, edgeScroll } from './ui/input';
import { float, renderCounter, renderCustomerFace, renderHud, renderPans, renderToasters, breadColor } from './ui/render';
import { mountScene } from './ui/scene';
import { showStart, showSummary } from './ui/screens';
import { beep } from './ui/sound';
import { $, popupOpen, ui } from './ui/state';
import { eggWord } from './game/pan';

const app = document.getElementById('app');
if (!app) throw new Error('#app is missing from index.html');
mountScene(app);
bindInput();
showStart();

/** Read-only view for the verify bot and the test runner: where things are and what the score is. */
Object.defineProperty(window, '__gtgt', { value: { get day() { return ui.day; }, get progress() { return ui.progress; }, get view() { return ui.view; } } });

function drainEvents(): void {
  const day = ui.day;
  if (!day) return;
  const events = day.events.splice(0);
  for (const e of events) {
    if (e.type === 'ding' || e.type === 'eggReady') {
      beep();
      if (e.type === 'ding') {
        const el = document.querySelector(`.toaster[data-tid="${e.toaster}"]`);
        el?.classList.remove('ding');
        if (el) void (el as HTMLElement).offsetWidth;
        el?.classList.add('ding');
        renderToasters();
        if (ui.view === 0) $('toKitchen').classList.add('dot');
        else if (el) {
          const r = el.getBoundingClientRect();
          float(Math.max(80, Math.min(innerWidth - 80, r.x + r.width / 2)), r.y + r.height * 0.3, 'Ding!');
        }
      } else if (ui.view === 0) $('toKitchen').classList.add('dot');
      else float(innerWidth / 2, innerHeight * 0.2, 'Egg ready!');
    }
    if (e.type === 'closed') {
      renderCounter();
      showSummary();
    }
  }
}

let last = performance.now();
let lastHalf = -1;
let lastEgg = '';
function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const day = ui.day;
  if (day && !day.over && !popupOpen()) {
    const hadCustomer = day.customer;
    const state = hadCustomer?.state;
    tickDay(day, ui.progress, dt);
    edgeScroll(dt);
    drainEvents();
    if (day.customer !== hadCustomer || day.customer?.state !== state) renderCounter();
    day.toasters.forEach((t, i) => {
      const el = document.getElementById('tb' + i);
      if (el && t.bread !== null) el.style.background = breadColor(t.bread);
    });
    const eggs = day.pans.map((p) => (p.egg === null ? '-' : eggWord(p.egg) + Math.floor(p.egg * 2))).join();
    if (eggs !== lastEgg) {
      lastEgg = eggs;
      renderPans();
    }
    const half = Math.floor(day.t * 2);
    if (half !== lastHalf) {
      lastHalf = half;
      renderHud();
      if (day.customer && day.customer.state !== 'leaving') renderCustomerFace();
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

$('app').dataset.ready = 'true';
