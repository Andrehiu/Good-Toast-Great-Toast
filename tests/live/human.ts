import type { CDPSession, Page } from '@playwright/test';
import type { Pt } from './driver';

const profiles = {
  beginner: { pause: [600, 1400], read: [1800, 3500], hold: [80, 160], sigma: 7, bias: 4,
    speed: [320, 560], bow: [.05, .16], overshoot: .30, extra: [8, 18], miss: .12, error: [25, 45] },
  practised: { pause: [220, 450], read: [300, 700], hold: [60, 110], sigma: 3.5, bias: 2,
    speed: [700, 1250], bow: [.02, .09], overshoot: .10, extra: [4, 9], miss: .03, error: [20, 35] },
} as const;

type Profile = keyof typeof profiles;
type Trace = { kind: 'tap' | 'drag' | 'spread'; from: Pt; to: Pt; start: Pt; end: Pt; missed: boolean };

/** Seed the thumb independently of the game. Record actual CDP coordinates, including the last jitter sample. */
export class Human {
  readonly log: Trace[] = [];
  private readonly p: typeof profiles[Profile];
  private state: number;

  constructor(private readonly cdp: CDPSession, private readonly page: Page, readonly profile: Profile, readonly seed: number,
    private readonly record?: (gesture: Trace) => void) {
    this.p = profiles[profile];
    this.state = seed >>> 0;
  }

  private trace(gesture: Trace): void {
    this.log.push(gesture);
    this.record?.(gesture);
  }

  // Mulberry32, matching the reference generator.
  private random(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let x = Math.imul(this.state ^ (this.state >>> 15), this.state | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32;
  }

  private range([lo, hi]: Pt): number { return lo + this.random() * (hi - lo); }
  private noise(): number {
    return Math.sqrt(-2 * Math.log(1 - this.random())) * Math.cos(2 * Math.PI * this.random());
  }

  private aim([x, y]: Pt, scale = 1): Pt {
    const sigma = this.p.sigma * scale;
    return [x + sigma * this.noise(), y + this.p.bias + sigma * this.noise()];
  }

  private send(type: 'touchStart' | 'touchMove' | 'touchEnd', point?: Pt) {
    return this.cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: point ? [{ x: point[0], y: point[1], force: .6, radiusX: 12, radiusY: 12 }] : [],
    });
  }

  read() { return this.page.waitForTimeout(this.range(this.p.read)); }

  async tap(point: Pt): Promise<void> {
    await this.page.waitForTimeout(this.range(this.p.pause));
    const hit = this.aim(point);
    await this.send('touchStart', hit);
    await this.page.waitForTimeout(this.range(this.p.hold));
    await this.send('touchEnd');
    this.trace({ kind: 'tap', from: point, to: point, start: hit, end: hit, missed: false });
  }

  private async stroke(a: Pt, b: Pt, spreadSpeed?: number): Promise<Pt> {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const length = Math.hypot(dx, dy);
    const duration = Math.max(spreadSpeed ? 50 : 120, 1000 * length / (spreadSpeed ?? this.range(this.p.speed)));
    const frames = Math.max(3, Math.round(duration * .06));
    const bend = spreadSpeed ? 0 : (this.random() < .5 ? -1 : 1) * this.range(this.p.bow);
    const begin = performance.now();
    let point = a;
    for (let frame = 1; frame <= frames; frame++) {
      const t = frame / frames;
      const s = spreadSpeed ? t : t ** 3 * (10 - 15 * t + 6 * t * t);
      const bow = bend * Math.sin(Math.PI * s);
      point = [a[0] + dx * s - dy * bow + this.noise() * .4, a[1] + dy * s + dx * bow + this.noise() * .4];
      // Account for time spent awaiting CDP on a busy renderer.
      const wait = begin + t * duration + this.noise() * 2 - performance.now();
      if (wait > 0) await this.page.waitForTimeout(wait);
      await this.send('touchMove', point);
    }
    return point;
  }

  async drag(from: Pt, to: Pt, { allowMiss = true, exactRelease = false } = {}): Promise<void> {
    await this.page.waitForTimeout(this.range(this.p.pause));
    const start = this.aim(from, .6);
    let target = exactRelease ? to : this.aim(to);
    const missed = !exactRelease && allowMiss && this.random() < this.p.miss;
    if (missed) {
      const angle = this.random() * 2 * Math.PI, distance = this.range(this.p.error);
      target = [target[0] + Math.cos(angle) * distance, target[1] + Math.sin(angle) * distance];
    }
    await this.send('touchStart', start);
    await this.page.waitForTimeout(this.range([40, 120]));
    let cursor = start;
    if (!missed && this.random() < this.p.overshoot) {
      const dx = target[0] - start[0], dy = target[1] - start[1];
      const extra = this.range(this.p.extra) / (Math.hypot(dx, dy) || 1);
      cursor = await this.stroke(start, [target[0] + extra * dx, target[1] + extra * dy]);
    }
    let end = await this.stroke(cursor, target);
    // A boundary probe specifies a precise release, even though the approach is human.
    if (exactRelease) {
      await this.send('touchMove', to);
      end = to;
    }
    await this.page.waitForTimeout(this.range([30, 90]));
    await this.send('touchEnd');
    this.trace({ kind: 'drag', from, to, start, end, missed });
  }

  async scribble({ x, y, width, height }: { x: number; y: number; width: number; height: number }): Promise<void> {
    await this.page.waitForTimeout(this.range(this.p.pause));
    const from: Pt = [x + width * .1, y + height * .12];
    const start = this.aim(from, .5);
    await this.send('touchStart', start);
    const speed = this.range(this.p.speed) * .8;
    let end = start;
    for (let row = 0; row < 6; row++) {
      const edge = row % 2 ? this.range([.05, .15]) : this.range([.9, .98]);
      end = await this.stroke(end, [x + width * edge, y + height * (.12 + .76 * row / 5) + this.noise() * 2], speed);
    }
    await this.send('touchEnd');
    this.trace({ kind: 'spread', from, to: [from[0], y + height * .88], start, end, missed: false });
  }
}
