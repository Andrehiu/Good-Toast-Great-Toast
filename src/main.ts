import './style.css';
import { tickDay } from './game/day';
import { bindInput, edgeScroll } from './ui/input';
import { float, renderCounter, renderHud } from './ui/render';
import { mountScene } from './ui/scene';
import { showStart, showSummary } from './ui/screens';
import { app, initStage, updateCamera, where } from './ui/stage';
import { Loop, isMuted, sfx, toggleMute } from './ui/sound';
import { $, popupOpen, ui } from './ui/state';
import { loadProgress } from './ui/persist';
import { buildCounter, ding, syncWorld } from './ui/views';

function drainEvents(): void {
  const day = ui.day;
  if (!day) return;
  for (const e of day.events.splice(0)) {
    if (e.type === 'ding' || e.type === 'eggReady') {
      sfx(e.type === 'ding' ? 'ding' : 'chirp');
      if (e.type === 'ding') {
        ding(e.toaster);
        if (ui.view === 0) $('toKitchen').classList.add('dot');
        else {
          const r = where(`toaster${e.toaster}`);
          if (r) float(Math.max(80, Math.min(innerWidth - 80, r.x + r.width / 2)), r.y + r.height * 0.3, 'Ding!');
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

const sizzle = new Loop('sizzle', 0.25);
let lastHalf = -1;
let lastCustomer: object | null = null;
function frame(dtMs: number): void {
  const dt = Math.min(0.1, dtMs / 1000);
  const day = ui.day;
  if (day && !day.over && !popupOpen()) {
    const hadCustomer = day.customer;
    const state = hadCustomer?.state;
    tickDay(day, ui.progress, dt);
    edgeScroll(dt);
    drainEvents();
    if (day.customer && day.customer !== lastCustomer) sfx('clink');
    lastCustomer = day.customer;
    sizzle.set(day.pans.some((p) => p.egg !== null));
    if (day.customer !== hadCustomer || day.customer?.state !== state) renderCounter();
    const half = Math.floor(day.t * 2);
    if (half !== lastHalf) {
      lastHalf = half;
      renderHud();
    }
  }
  if (!day || day.over || popupOpen()) sizzle.set(false);
  updateCamera(dt);
  if (day) syncWorld(day, dt);
}

async function boot(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) throw new Error('#app is missing from index.html');
  ui.progress = loadProgress();
  mountScene(root);
  await initStage(root);
  buildCounter();
  bindInput();
  const mute = $('mute');
  const paintMute = (): void => {
    mute.classList.toggle('off', isMuted());
    mute.setAttribute('aria-pressed', String(isMuted()));
    mute.setAttribute('aria-label', isMuted() ? 'Sound off' : 'Sound on');
  };
  paintMute();
  mute.onclick = () => {
    toggleMute();
    paintMute();
  };
  showStart();
  app.ticker.add((t) => frame(t.deltaMS));
  /** Read-only view for the verify bot and the test runner: the score, and where things are on screen. */
  Object.defineProperty(window, '__gtgt', { value: { get day() { return ui.day; }, get progress() { return ui.progress; }, get view() { return ui.view; }, where } });
  root.dataset.ready = 'true';
  if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
void boot();
