import { frameReport } from './ui/frameReport';
import './style.css';
import { syncHints } from './ui/hints';
import { tickDay } from './game/day';
import { bindInput } from './ui/input';
import { float, renderCounter, renderHud } from './ui/render';
import { mountScene } from './ui/scene';
import { showStart, showSummary } from './ui/screens';
import { app, initStage, moving, updateCamera, where } from './ui/stage';
import { Loop, ambience, isMuted, sfx, toggleMute } from './ui/sound';
import { buzz } from './ui/haptics';
import { dingPitch, poppedDoneness } from './ui/pitch';
import { BurnWarning } from './ui/burnWarn';
import { sizzleVolume } from './ui/sizzle';
import { emit } from './features/events';
import { loadFeatures } from './features/registry';
import { mountLayers } from './features/layers';
import { $, popupOpen, ui, viewW } from './ui/state';
import { loadProgress } from './ui/persist';
import { bootBehind } from './ui/boot';
import { ding, syncWorld, feelState } from './ui/views';

function drainEvents(): void {
  const day = ui.day;
  if (!day) return;
  for (const e of day.events.splice(0)) {
    if (e.type === 'ding' || e.type === 'eggReady') {
      sfx(e.type === 'ding' ? 'ding' : 'chirp', e.type === 'ding' ? { pitch: dingPitch(poppedDoneness(day.toasters)) } : undefined);
      if (e.type === 'ding') {
        ambience.duck();
        buzz('pop');
        ding(e.toaster);
        {
          const r = where(`toaster${e.toaster}`);
          if (r && ui.day?.slots.some(Boolean)) float(Math.max(80, Math.min(viewW() - 80, r.x + r.width / 2)), innerHeight * .49, 'Ding!');
        }
      } else float(viewW() / 2, innerHeight * 0.43, 'Egg ready!');
    }
    if (e.type === 'served') emit('customerServed', e);
    if (e.type === 'closed') {
      emit('dayEnd');
      renderCounter();
      showSummary();
      sfx('summary', { jitter: 0 });
    }
    if (e.type === 'review') sfx('chirp', { volume: .45, pitch: 0.75 + e.review.stars * .06 });
  }
}

const burnWarning = new BurnWarning();
const sizzle = new Loop('sizzle', 0.25);
const portrait = matchMedia('(orientation: portrait)');
let lastHalf = -1;
let lastCustomers = new Set<object>();
let lastDay: object | null = null;
function frame(dtMs: number): void {
  const dt = Math.min(0.1, dtMs / 1000);
  const day = ui.day;
  const paused = popupOpen() || portrait.matches || document.hidden;
  frameReport?.sample(day, paused);
  if (day && !day.over && !paused) {
    tickDay(day, ui.progress, dt);
    if (day !== lastDay) {
      lastDay = day;
      emit('dayStart');
    }
    drainEvents();
    for (const c of lastCustomers) if (!day.customers.includes(c as never)) emit('customerLeft', c);
    emit('tick', dt);
    if (day.customers.some(c => !lastCustomers.has(c))) sfx('clink');
    lastCustomers = new Set(day.customers);
    const cooked = day.pans.reduce((m, p) => (p.egg === null ? m : Math.max(m, p.egg)), -1);
    for (const t of day.toasters) {
      const step = burnWarning.step(t, day.t);
      if (step) sfx(`warn${step}` as 'warn1' | 'warn2' | 'warn3', { jitter: 0 });
    }
    sizzle.setVolume(sizzleVolume(cooked));
    sizzle.set(cooked >= 0);
    ambience.set(true);
    renderCounter();
    const half = Math.floor(day.t * 2);
    if (half !== lastHalf) {
      lastHalf = half;
      renderHud();
    }
  }
  if (!day || day.over || paused) {
    sizzle.set(false);
    ambience.set(false);
  }
  updateCamera();
  if (day) syncWorld(day, paused ? 0 : dt);
  syncHints();
}

async function boot(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) throw new Error('#app is missing from index.html');
  ui.progress = loadProgress();
  mountScene(root);
  mountLayers(root);
  await initStage(root);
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
  loadFeatures();
  showStart();
  // The screen's button handlers update game state before the click bubbles here.
  $('over').addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const button = e.target.closest<HTMLButtonElement>('button');
    if (!button) return;
    if ((button.id === 'b1' || button.id === 'b5') && ui.day && !ui.day.over) sfx('chirp');
    else if (button.id === 'rvopen' && $('rv').style.display === 'grid') sfx('page');
    else if (button.dataset.buy && ui.progress.owned.includes(button.dataset.buy)) sfx('coin');
  });
  app.ticker.add((t) => frame(t.deltaMS));
  /** Read-only view for the verify bot and the test runner: the score, and where things are on screen. */
  Object.defineProperty(window, '__gtgt', { value: { get day() { return ui.day; }, get progress() { return ui.progress; }, where, feelState, moving } });
  root.dataset.ready = 'true';
  if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
void bootBehind(document.getElementById('boot'), boot, {
  retry() {
    const button = document.createElement('button');
    button.textContent = 'Try again';
    button.style.cssText = 'min-height:44px;padding:0 24px;border:0;border-radius:22px;background:#236656;color:#fff';
    button.onclick = () => location.reload();
    return button;
  },
  after(ms, fn) {
    const timer = setTimeout(fn, ms);
    return () => clearTimeout(timer);
  },
});
