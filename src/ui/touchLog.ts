// Touch recorder for the owner's test phone. On only with ?qa or #qa (see frameReport.ts); normal players never run it.
// It watches the same events as input.ts from the outside: it reads the game just before and just after each one, so what
// it writes down is what the game did. Everything stays in memory until the player taps Share or Copy. No network.
import type { Day } from '../game/types';
import { coverage } from '../game/plate';
import { on as onGame } from '../features/events';
import { frameReport } from './frameReport';
import { hatchCustomer } from './hatch';
import { gestureNow } from './input';
import { hit, names, where, type Box } from './stage';
import { popupOpen, ui, viewW, type Tool } from './state';

/** ms since the finger landed, x, y in CSS px. A fourth entry marks a sub-frame point the browser had folded into the next one. */
export type TouchPoint = [ms: number, x: number, y: number, folded?: 1];
export type Outcome =
  | 'ok' // the game changed
  | 'part' // spreading or grating got further but is not finished
  | 'refused' // the game said no, in words
  | 'nothing' // no change and no words
  | 'cancelled' // the gesture was taken away before the finger lifted
  | 'ignored'; // the game never looked at this finger

export interface TouchGesture {
  /** When the finger landed, ms since the recording began. */
  t: number;
  /** What input.ts made of it: "drag:bread", "lever", "rub", "cut", "grate", "pan", or "tap". */
  did: string;
  /** What was under the finger at the start and at the end. */
  from: string | null;
  to: string | null;
  tool: Tool | null;
  /** How it ended: "pointerup", or the event that took it away. */
  end: string;
  out: Outcome;
  say?: string;
  path: TouchPoint[];
  /** ms from the touch to the start of the first frame that shows a change; null when nothing ever showed. Not a pixel time. */
  show: number | null;
  /** How long events waited before the game saw them: the touch, and the slowest move. */
  wait: [down: number, move: number];
  /** ms the game spent handling: the touch, all moves, the slowest move, the lift. */
  work: [down: number, moves: number, slowest: number, up: number];
  /** Longest gap between frames while the finger was down. */
  gap: number;
  /** Which customer (0 front, 1 second, -1 none) sat in each seat. */
  seats: [number, number];
  /** The parts of the Day that differ from the gesture before, as they were just before the touch. */
  day: Partial<Day>;
}

export interface TouchLayout {
  /** Applies to gestures from this moment on. */
  t: number;
  w: number;
  h: number;
  view: number;
  /** Bottom of the customer hatch and the two seats: the kitchen's place on screen follows from these. */
  hatch: number;
  seats: [Box, Box];
  boxes: Record<string, Box>;
}

export interface TouchRecording {
  v: 1;
  device: { dpr: number; app: boolean; agent: string };
  progress: { day: number; owned: string[] };
  layouts: TouchLayout[];
  gestures: TouchGesture[];
  frames: { count: number; typical: number; p95: number; worst: number };
  /** Gestures left out once the recording was full. */
  dropped: number;
}

/** About 1.5 MB of text, far more than one day needs. */
const MAX_POINTS = 60_000;
const DAY_KEYS = ['number', 't', 'length', 'rng', 'plan', 'special', 'toasters', 'pans', 'slots', 'customer', 'secondCustomer', 'nextCustomerAt', 'customersToday', 'ledger'] as const;
const PLACES = [/^dial/, /^lever/, /^(tub:|knife)/, /^slice/, /^plate/, /^toast\d/, /^bin/, /^carton/, /^panegg/, /^trash/, /^toaster\d/, /^pan\d/, /^slot/];
const PAGE_PLACES = { '[data-reply]': 'reply', '#layer-cafe-back': 'waffle', '#hatch': 'hatch', '#hud': 'top bar' };

const tenth = (n: number): number => Math.round(n * 10) / 10;
const round = (b: Box): Box => ({ x: tenth(b.x), y: tenth(b.y), width: tenth(b.width), height: tenth(b.height) });
const trim = (_: string, v: unknown): unknown => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);

/** What a player would call a change. Leaves out everything that moves by itself, such as browning. */
function facts(day: Day): string {
  return JSON.stringify([
    ui.tool,
    day.slots.map((p) => p && [p.cut, p.tops, p.grated, p.spreads.map((s) => [s.kind, s.cells.length, s.mashTaps])]),
    day.toasters.map((t) => [t.bread !== null, t.on, t.dial]),
    day.pans.map((p) => p.egg !== null),
    day.customers.map((c) => [c.state, c.askedHuh, c.items.map((i) => i.done)]),
    day.ledger.plates, day.ledger.binned, day.ledger.ingredients,
  ]);
}

/** How far along the toast is that a spread or the grater is working on, as a share of done. */
function progressOf(day: Day, did: string, from: string | null): number | null {
  const plate = day.slots[Number(from?.slice(-1))];
  if (did === 'rub') return plate?.spreads.length ? coverage(plate.spreads[plate.spreads.length - 1]!) / 80 : 0;
  return did === 'grate' ? (plate?.grated ?? 0) / .5 : null;
}

const placeAt = (x: number, y: number): string | null => {
  const all = names('');
  for (const group of PLACES) {
    const found = hit(all.filter((n) => group.test(n)), x, y);
    if (found) return found;
  }
  return hit(['cust0', 'cust1'], x, y);
};

type Open = { g: TouchGesture; id: number; stamp: number; facts: string; asked: boolean };
type Touch = PointerEvent;

export class TouchLog {
  private day: Day | null = null;
  private zero = 0;
  private layouts: TouchLayout[] = [];
  private gestures: TouchGesture[] = [];
  private gaps: number[] = [];
  private points = 0;
  private dropped = 0;
  private moved = false;
  private sent: Record<string, string> = {};
  private open: Open | null = null;
  private lastFrame = 0;
  // Read just before the game handles an event.
  private at = 0;
  private was: string | null = null;
  private words: Element | undefined;
  private before: { day: Partial<Day>; facts: string; tool: Tool | null } | null = null;

  /** Put the recorder on both sides of the game's own listeners. */
  around(bindInput: () => void): void {
    const pointer = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'] as const;
    for (const type of pointer) addEventListener(type, this.pre, { capture: true });
    for (const type of ['blur', 'resize']) addEventListener(type, this.pre, { capture: true });
    document.addEventListener('visibilitychange', this.pre, { capture: true });
    bindInput();
    addEventListener('pointerdown', this.down);
    addEventListener('pointermove', this.move);
    addEventListener('pointerup', this.up);
    for (const type of ['pointercancel', 'lostpointercapture', 'blur', 'resize']) addEventListener(type, this.taken);
    document.addEventListener('visibilitychange', this.taken);
    requestAnimationFrame(this.frame);
    onGame('dayEnd', () => setTimeout(() => this.offer()));
  }

  private readonly floats = (): Element | undefined => {
    const all = document.getElementsByClassName('float');
    return all[all.length - 1];
  };

  private readonly pre = (e: Event): void => {
    this.was = gestureNow();
    this.words = this.floats();
    if (e.type === 'pointerdown') {
      const day = ui.day;
      const playing = day && !day.over && !popupOpen() && innerWidth > innerHeight;
      if (day && day !== this.day) this.reset(day, e.timeStamp);
      this.before = playing ? { day: this.changes(day), facts: facts(day), tool: ui.tool && { ...ui.tool } } : null;
    }
    this.at = performance.now();
  };

  private reset(day: Day, now: number): void {
    this.day = day;
    this.zero = now;
    this.layouts = [];
    this.gestures = [];
    this.gaps = [];
    this.sent = {};
    this.points = this.dropped = 0;
    this.open = null;
  }

  /** Only what is new since the last touch, so a day stays small enough to copy. */
  private changes(day: Day): Partial<Day> {
    const part: Record<string, unknown> = {};
    for (const key of DAY_KEYS) {
      const text = JSON.stringify(day[key], trim) ?? 'null';
      if (this.sent[key] === text) continue;
      this.sent[key] = text;
      part[key] = JSON.parse(text);
    }
    return part as Partial<Day>;
  }

  private said(): string | undefined {
    const last = this.floats();
    return last && last !== this.words ? last.textContent ?? undefined : undefined;
  }

  private readonly down = (e: Touch): void => {
    const spent = performance.now() - this.at;
    const { before, day } = this;
    if (!before || !day) return;
    if (this.open && e.isPrimary) this.close('lost', 'nothing');
    if (this.points > MAX_POINTS) {
      this.dropped++;
      return;
    }
    this.look(e.timeStamp);
    // While one finger is down, even one resting on empty counter, the game does not look at any other.
    const did = e.isPrimary ? gestureNow() ?? 'tap' : 'none';
    const customers = day.customers;
    const g: TouchGesture = {
      t: tenth(e.timeStamp - this.zero), did, from: this.under(e), to: null, tool: before.tool, end: '', out: 'nothing',
      path: [[0, tenth(e.clientX), tenth(e.clientY)]], show: null, wait: [tenth(this.at - e.timeStamp), 0], work: [tenth(spent), 0, 0, 0], gap: 0,
      seats: [0, 1].map((i) => { const c = hatchCustomer(i); return c ? customers.indexOf(c) : -1; }) as [number, number], day: before.day,
    };
    this.points++;
    if (did === 'none') {
      this.gestures.push({ ...g, to: g.from, end: 'pointerdown', out: 'ignored' });
      return;
    }
    this.open = { g, id: e.pointerId, stamp: e.timeStamp, facts: before.facts, asked: false };
    const say = this.said();
    if (say) g.say = say;
    if (did.startsWith('drag') || say || facts(day) !== before.facts) this.shown();
  };

  private readonly move = (e: Touch): void => {
    const { open, day } = this;
    if (!open || open.id !== e.pointerId) return;
    const spent = performance.now() - this.at;
    const { g } = open;
    g.wait[1] = Math.max(g.wait[1], tenth(this.at - e.timeStamp));
    g.work[1] += spent;
    g.work[2] = Math.max(g.work[2], tenth(spent));
    const folded = e.getCoalescedEvents?.() ?? [];
    for (const p of folded.slice(0, -1)) this.point(open, p, true);
    this.point(open, e);
    const say = this.said();
    if (say) g.say = say;
    // Cutting finishes mid-swipe; grating shows as soon as it bites.
    if (g.show === null && !open.asked && (say || (this.was && !gestureNow()) || (g.did === 'grate' && day && facts(day) !== open.facts))) this.shown();
  };

  private readonly up = (e: Touch): void => {
    const { open } = this;
    if (!open || open.id !== e.pointerId) return;
    open.g.work[3] = tenth(performance.now() - this.at);
    this.point(open, e);
    const say = this.said();
    if (say) open.g.say = say;
    this.close('pointerup', this.was && popupOpen() ? 'cancelled' : null);
  };

  private readonly taken = (e: Event): void => {
    if (e.type === 'resize') this.moved = true; // the kitchen is laid out again by the next frame
    const { open } = this;
    if (!open) return;
    const pointer = 'pointerId' in e;
    if (pointer && open.id !== e.pointerId) return;
    if (pointer && e.type === 'pointercancel') this.point(open, e as Touch);
    if (this.was && !gestureNow()) this.close(e.type, 'cancelled');
    else if (e.type === 'pointercancel') this.close(e.type, null);
  };

  private point({ g, stamp }: Open, e: Touch, folded = false): void {
    const p: TouchPoint = [tenth(e.timeStamp - stamp), tenth(e.clientX), tenth(e.clientY)];
    if (folded) p.push(1);
    g.path.push(p);
    this.points++;
  }

  private close(end: string, forced: Outcome | null): void {
    const { open, day } = this;
    this.open = null;
    if (!open || !day) return;
    const { g } = open;
    const [, x, y] = g.path[g.path.length - 1]!;
    const changed = facts(day) !== open.facts;
    const share = progressOf(day, g.did, g.from);
    g.end = end;
    g.to = placeAt(x, y);
    g.out = forced ?? (changed ? (share !== null && share < 1 ? 'part' : 'ok') : g.say ? 'refused' : 'nothing');
    g.work[1] = tenth(g.work[1]);
    if (g.show === null && !open.asked && (changed || g.say)) this.shown(open);
    this.gestures.push(g);
  }

  /** Time the frame that will draw what just changed. */
  private shown(open = this.open): void {
    if (!open) return;
    open.asked = true;
    requestAnimationFrame(() => (open.g.show = tenth(performance.now() - open.stamp)));
  }

  private under(e: Touch): string | null {
    const target = e.target;
    if (target instanceof Element) for (const [selector, name] of Object.entries(PAGE_PLACES)) if (target.closest(selector)) return name;
    return placeAt(e.clientX, e.clientY);
  }

  /** Note where everything is, once per screen size. */
  private look(now: number): void {
    if (this.layouts.length && !this.moved) return;
    this.moved = false;
    const rect = (id: string): Box => round(document.getElementById(id)?.getBoundingClientRect() ?? { x: 0, y: 0, width: 0, height: 0 });
    const hatch = rect('hatch');
    const boxes: Record<string, Box> = {};
    for (const name of names('')) {
      const box = where(name);
      if (box) boxes[name] = round(box);
    }
    this.layouts.push({
      t: tenth(now - this.zero), w: innerWidth, h: innerHeight, view: viewW(), hatch: tenth(hatch.y + hatch.height),
      seats: [rect('seat0'), rect('seat1')], boxes,
    });
  }

  private readonly frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const day = ui.day;
    if (!day || day.over || day !== this.day || popupOpen() || document.hidden) {
      this.lastFrame = 0;
      return;
    }
    if (this.lastFrame) {
      const gap = tenth(now - this.lastFrame);
      this.gaps.push(gap);
      if (this.open) this.open.g.gap = Math.max(this.open.g.gap, gap);
    }
    this.lastFrame = now;
  };

  data(): TouchRecording {
    const sorted = this.gaps.slice().sort((a, b) => a - b);
    const at = (share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0;
    return {
      v: 1,
      device: { dpr: devicePixelRatio, app: matchMedia('(display-mode: standalone)').matches, agent: navigator.userAgent },
      progress: { day: ui.progress.day, owned: [...ui.progress.owned] },
      layouts: this.layouts,
      gestures: this.gestures.slice().sort((a, b) => a.t - b.t),
      frames: { count: sorted.length, typical: at(.5), p95: at(.95), worst: sorted[sorted.length - 1] ?? 0 },
      dropped: this.dropped,
    };
  }

  /** Two buttons on the day's results. The recording leaves the phone only when one is tapped. */
  private offer(): void {
    const title = document.getElementById('summary-title');
    if (!title || !this.gestures.length) return;
    const text = JSON.stringify(this.data());
    const row = document.createElement('div');
    row.id = 'touchLog';
    row.style.cssText = 'display:flex;gap:8px;align-items:center;justify-content:center;font-size:13px';
    const note = document.createElement('span');
    note.setAttribute('role', 'status');
    note.textContent = `${this.gestures.length} touches recorded, ${Math.ceil(text.length / 1024)} KB`;
    row.append(note);
    const button = (label: string, act: () => Promise<unknown>, done: string): void => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = 'margin:0;padding:0 16px';
      b.onclick = () => void act().then(() => (note.textContent = done), (error: unknown) => {
        if ((error as Error | null)?.name === 'AbortError') return; // closed the share sheet
        note.textContent = 'Hold the text to copy it';
        const box = document.createElement('textarea');
        box.readOnly = true;
        box.value = text;
        box.style.cssText = 'width:120px;height:44px;user-select:text;-webkit-user-select:text';
        row.append(box);
        box.select();
      });
      row.append(b);
    };
    const file = new File([text], 'good-toast-touches.txt', { type: 'text/plain' });
    if (navigator.canShare?.({ files: [file] })) button('Share', () => navigator.share({ files: [file] }), 'Shared');
    button('Copy', async () => navigator.clipboard.writeText(text), 'Copied');
    title.after(row);
  }
}

export const touchLog = frameReport ? new TouchLog() : null;
