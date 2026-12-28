// Plays recorded touches through the game's real input, hit areas and rules, without a browser.
// Only drawing and sound are stand-ins. Each touch starts from the kitchen as it was when the finger landed, so one
// changed answer cannot spoil the touches after it. Timing on a phone cannot be replayed: that stays in the recording.
import { Culler, Texture } from 'pixi.js';
import { vi } from 'vitest';
import { newDay, tickDay } from '../../src/game/day';
import { newProgress } from '../../src/game/shop';
import type { Customer, Day } from '../../src/game/types';
import type { TouchGesture, TouchLayout, TouchPoint, TouchRecording } from '../../src/ui/touchLog';

const held = vi.hoisted(() => ({ seats: [-1, -1] as number[], day: null as { customers: unknown[] } | null }));
vi.mock('../../src/art/pixi/fx', async () => {
  const { Container } = await import('pixi.js');
  class Part extends Container {
    readonly slot = this.addChild(new Container());
    spawn(): void {}
    done(): void {}
    heating(): void {}
    async setLever(): Promise<void> {}
    async setDial(): Promise<void> {}
    async ding(): Promise<void> {}
    async crack(): Promise<void> {}
    async setStage(): Promise<void> {}
  }
  return { DUR: {}, EASE: {}, ToasterView: Part, PanEgg: Part, Particles: Part, lerp: (a: number, b: number, t: number) => a + (b - a) * t, reducedMotion: () => true, swipe: vi.fn(), tween: async () => undefined };
});
vi.mock('../../src/art/pixi/dish', async () => {
  const { Container } = await import('pixi.js');
  return { DishView: class extends Container { doneness = 0; open = 0; melt = 0; setCut(): void {} paintSpread(): void {} } };
});
vi.mock('../../src/art/pixi/light', () => ({ margin: 0, litWall: () => Texture.WHITE }));
vi.mock('../../src/art/pixi/atlas', () => ({ loadArt: async () => ({ load: async () => undefined, tex: () => Texture.WHITE }) }));
vi.mock('../../src/ui/hatch', () => ({ hatchCustomer: (i: number) => held.day?.customers[held.seats[i]!] ?? null, highlightCustomer: vi.fn(), renderCounter: vi.fn() }));
vi.mock('../../src/ui/render', async (original) => ({ ...(await original<object>()), renderCounter: vi.fn(), renderHud: vi.fn(), renderTools: vi.fn() }));
vi.mock('../../src/ui/screens', () => ({ openBook: vi.fn(), openReviews: vi.fn(), openTicket: vi.fn() }));
vi.mock('../../src/ui/sound', () => ({ sfx: vi.fn(), isMuted: () => true, Loop: class { set(): void {} } }));

// ---- a page just big enough for the input code ----
type Listener = { type: string; fn: (e: unknown) => void; capture: boolean };
const listeners: Listener[] = [];
const listen = (type: string, fn: Listener['fn'], opts?: boolean | { capture?: boolean }): void =>
  void listeners.push({ type, fn, capture: typeof opts === 'object' ? !!opts.capture : !!opts });
const rects: Record<string, { x: number; y: number; width: number; height: number }> = {};
class FakeElement {
  id = '';
  textContent = '';
  className = '';
  hidden = false;
  readonly style: Record<string, string> = {};
  readonly classList = { add: () => undefined, toggle: () => undefined };
  addEventListener(): void {}
  closest(): null { return null; }
  hasPointerCapture(): boolean { return true; }
  remove(): void { floats.splice(floats.indexOf(this), 1); }
  getBoundingClientRect() {
    const r = rects[this.id] ?? { x: 0, y: 0, width: 0, height: 0 };
    return { ...r, left: r.x, top: r.y, right: r.x + r.width, bottom: r.y + r.height };
  }
}
const floats: FakeElement[] = [];
const page = new Map<string, FakeElement>();
const element = (id: string): FakeElement => {
  if (!page.has(id)) page.set(id, Object.assign(new FakeElement(), { id }));
  return page.get(id)!;
};
let clock = 0;
let frames: ((t: number) => void)[] = [];
Object.assign(globalThis, {
  addEventListener: listen, Element: FakeElement, innerWidth: 844, innerHeight: 390, devicePixelRatio: 2,
  matchMedia: () => ({ matches: false }), window: globalThis,
  requestAnimationFrame: (fn: (t: number) => void) => frames.push(fn),
  document: {
    hidden: false, documentElement: { clientWidth: 844 }, getElementById: element, createElement: () => new FakeElement(),
    getElementsByClassName: () => floats, body: { appendChild: (f: FakeElement) => floats.push(f) }, addEventListener: listen,
  },
});
vi.spyOn(performance, 'now').mockImplementation(() => clock);
vi.spyOn(Culler.shared, 'cull').mockReturnValue(undefined as never);

const { app, initStage, updateCamera, where } = await import('../../src/ui/stage');
const { buildKitchen } = await import('../../src/ui/views');
const { bindInput } = await import('../../src/ui/input');
const { TouchLog } = await import('../../src/ui/touchLog');
const { ui } = await import('../../src/ui/state');
vi.spyOn(app, 'init').mockResolvedValue(undefined);
Object.assign(app, { renderer: { canvas: {}, generateTexture: () => new Texture() } });
await initStage({ prepend: () => undefined } as unknown as HTMLElement);
const log = new TouchLog();
log.around(bindInput);

export { ui, where };
export const PHONE: TouchLayout = {
  t: 0, w: 844, h: 390, view: 844, hatch: 128.7,
  seats: [{ x: 8, y: 34, width: 410, height: 84 }, { x: 426, y: 34, width: 410, height: 84 }], boxes: {},
};

/** Give the page a screen of this size, with the hatch and the kitchen where that phone had them. */
export function screen(l: TouchLayout): void {
  Object.assign(globalThis, { innerWidth: l.w, innerHeight: l.h });
  (document.documentElement as { clientWidth: number }).clientWidth = l.view;
  rects.hatch = { x: 0, y: 0, width: l.view, height: l.hatch };
  rects.seat0 = l.seats[0];
  rects.seat1 = l.seats[1];
}

/** Open the kitchen on a day: from a recording, or a new one. */
export function open(day: Day, seats: readonly number[] = [0, 1]): void {
  held.day = ui.day = day;
  held.seats = [...seats];
  buildKitchen(day);
  updateCamera();
}

let id = 1;
function send(type: string, at: number, p?: readonly [number, number], folded: TouchPoint[] = [], finger = { id, primary: true }): void {
  // The clock of the day runs under the finger, so a toaster can pop mid-drag as it did for real.
  if (ui.day && at > clock) tickDay(ui.day, ui.progress, (at - clock) / 1000);
  clock = Math.max(clock, at);
  const e: Record<string, unknown> = { type, timeStamp: at };
  if (p) {
    Object.assign(e, {
      clientX: p[0], clientY: p[1], pointerId: finger.id, isPrimary: finger.primary, button: 0, pointerType: 'touch', isTrusted: false, target: element('stage'),
      getCoalescedEvents: () => [...folded.map(([, x, y]) => ({ ...e, clientX: x, clientY: y })), e],
    });
  }
  for (const capture of [true, false]) for (const l of listeners.slice()) if (l.type === type && l.capture === capture) l.fn(e);
  const now = frames;
  frames = [];
  for (const fn of now) fn(clock);
}

/** One finger: down, along the path, then whatever ended it. Points carry ms since the touch. */
export function touch(path: readonly TouchPoint[], end = 'pointerup'): void {
  const start = clock + 50;
  const main = path.filter((p) => !p[3]);
  const last = end === 'pointerup' || end === 'pointercancel' ? main[main.length - 1]! : null;
  let folded: TouchPoint[] = [];
  send('pointerdown', start, [path[0]![1], path[0]![2]]);
  for (const p of path.slice(1)) {
    if (p[3]) folded.push(p);
    else if (p !== last) {
      send('pointermove', start + p[0], [p[1], p[2]], folded);
      folded = [];
    }
  }
  if (last) send(end, start + last[0], [last[1], last[2]]);
  else send(end === 'lost' ? 'blur' : end, start + main[main.length - 1]![0], end === 'lostpointercapture' ? [0, 0] : undefined);
  id++;
}

/** A second finger lands and lifts while the first is still down. */
export const tapWithOtherFinger = (x: number, y: number): void => {
  send('pointerdown', clock + 5, [x, y], [], { id: 9000, primary: false });
  send('pointerup', clock + 80, [x, y], [], { id: 9000, primary: false });
};
export { log, send };

/** The Day a recorded touch started from, put together from the parts that changed since the first touch. */
function days(rec: TouchRecording): Day[] {
  const parts: Partial<Day> = {};
  return rec.gestures.map((g) => {
    Object.assign(parts, g.day);
    const day = newDay({ ...newProgress(), day: rec.progress.day - 1 }, { seed: 1 });
    Object.assign(day, structuredClone(parts), { events: [], reviews: [], over: false, result: null });
    return day;
  });
}

/** Touches on the page around the kitchen, and fingers the game never looked at, have nothing to replay. */
export const replayable = (g: TouchGesture): boolean => g.out !== 'ignored' && !['reply', 'waffle', 'hatch', 'top bar'].includes(g.from ?? '');

export interface Replay {
  /** The recording with each touch's outcome and built-in wait as today's code decides them. */
  now: TouchRecording;
  /** Touches whose outcome changed. */
  changed: { n: number; was: TouchGesture; is: TouchGesture }[];
  /** Largest distance, in px, between where the phone and this replay put the same thing. */
  drift: number;
}

export function replay(rec: TouchRecording): Replay {
  const changed: Replay['changed'] = [];
  let drift = 0;
  const all = days(rec);
  const gestures = rec.gestures.map((was, n) => {
    if (!replayable(was)) return was;
    const layout = rec.layouts.filter((l) => l.t <= was.t).pop() ?? rec.layouts[0]!;
    screen(layout);
    ui.progress = { ...newProgress(), day: rec.progress.day, owned: [...rec.progress.owned] };
    ui.tool = structuredClone(was.tool);
    open(all[n]!, was.seats);
    for (const [name, box] of Object.entries(layout.boxes)) {
      const b = where(name);
      if (b) drift = Math.max(drift, Math.abs(b.x - box.x), Math.abs(b.y - box.y), Math.abs(b.width - box.width), Math.abs(b.height - box.height));
    }
    touch(was.path, was.end);
    const is = log.data().gestures.at(-1);
    if (!is) return was;
    // `show` becomes how long today's code waits by design (a lever that answers on release waits for the release).
    // What only the phone can tell, its own delays and frames, stays as it was recorded.
    const { t, wait, work, gap, day } = was;
    const merged = { ...is, t, wait, work, gap, day };
    if (is.out !== was.out || is.did !== was.did) changed.push({ n, was, is: merged });
    return merged;
  });
  return { now: { ...rec, gestures }, changed, drift };
}

/** The first customer has ordered and been answered; the counter is otherwise empty. */
export function freshDay(seed = 4, day = 1): Day {
  ui.progress = { ...newProgress(), day: day - 1 };
  ui.tool = null;
  const d = newDay(ui.progress, { seed });
  tickDay(d, ui.progress, 1.1);
  const c = d.customer as Customer;
  c.state = 'waiting';
  c.since = d.t;
  return d;
}
