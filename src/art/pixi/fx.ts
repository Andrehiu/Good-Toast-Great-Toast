// Cooking and assembly motion for the Pixi play area: easing and duration tokens, tweens, pooled particles,
// the toaster (glow, heat shimmer, lever, dial, ding) and the egg in its pan (crack, setting, bubbling, browning).
// Everything moves transforms and alphas; the one filter is the heat shimmer, on the steam only.
import { Container, DisplacementFilter, Graphics, Sprite, Texture, Ticker } from 'pixi.js';
import type { EggState } from '../dish';
import type { SpriteName } from '../index';
import type { Art } from './atlas';

export const EASE = {
  linear: (t: number) => t,
  out: (t: number) => 1 - (1 - t) ** 3,
  in: (t: number) => t ** 3,
  inOut: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  /** overshoots a little and settles: springs, pops */
  spring: (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
};
/** Durations in ms. HOLD is how long each state stays put when motion is reduced. */
export const DUR = { fast: 160, base: 320, slow: 560, cook: 900, hold: 700 };

export const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Run onUpdate(k) with k eased from 0 to 1 over ms. With reduced motion it jumps to the end and holds. */
export function tween(ms: number, onUpdate: (k: number) => void, ease: (t: number) => number = EASE.inOut): Promise<void> {
  if (reducedMotion()) {
    onUpdate(1);
    return wait(DUR.hold);
  }
  return new Promise((done) => {
    let t = 0;
    const tick = (tk: Ticker): void => {
      t = Math.min(ms, t + tk.deltaMS);
      onUpdate(ease(t / ms));
      if (t >= ms) {
        Ticker.shared.remove(tick);
        done();
      }
    };
    Ticker.shared.add(tick);
  });
}
export const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, reducedMotion() ? Math.max(ms, DUR.hold) : ms));

/** Move a display object to (x, y) and scale s, optionally lifting it in an arc on the way. */
export function moveTo(o: Container, x: number, y: number, s: number, ms = DUR.slow, opts: { arc?: number; ease?: (t: number) => number } = {}): Promise<void> {
  const x0 = o.x, y0 = o.y, s0 = o.scale.x, arc = opts.arc ?? 0;
  return tween(ms, (k) => {
    o.position.set(lerp(x0, x, k), lerp(y0, y, k) - arc * Math.sin(Math.PI * k));
    o.scale.set(lerp(s0, s, k));
  }, opts.ease);
}

// ---- particles ----
interface Particle { s: Sprite; vx: number; vy: number; ay: number; spin: number; grow: number; life: number; age: number; a0: number }
/** A pool of sprites that fly, spin, grow and fade, then return to the pool. */
export class Particles extends Container {
  private readonly live: Particle[] = [];
  private readonly free: Sprite[] = [];
  private readonly tick = (tk: Ticker): void => this.step(tk.deltaMS / 1000);
  constructor(private readonly texture: Texture) {
    super();
    Ticker.shared.add(this.tick);
  }
  spawn(x: number, y: number, o: { vx?: number; vy?: number; ay?: number; spin?: number; grow?: number; life?: number; size?: number; alpha?: number }): void {
    if (reducedMotion()) return;
    const s = this.free.pop() ?? this.addChild(new Sprite(this.texture));
    s.visible = true;
    s.anchor.set(0.5);
    s.position.set(x, y);
    s.rotation = 0;
    s.scale.set(o.size ?? 1);
    s.alpha = o.alpha ?? 1;
    this.live.push({ s, vx: o.vx ?? 0, vy: o.vy ?? 0, ay: o.ay ?? 0, spin: o.spin ?? 0, grow: o.grow ?? 0, life: o.life ?? 1, age: 0, a0: s.alpha });
  }
  private step(dt: number): void {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i]!;
      p.age += dt;
      p.vy += p.ay * dt;
      p.s.x += p.vx * dt;
      p.s.y += p.vy * dt;
      p.s.rotation += p.spin * dt;
      p.s.scale.set(p.s.scale.x * (1 + p.grow * dt));
      const k = p.age / p.life;
      p.s.alpha = p.a0 * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8);
      if (k >= 1) {
        p.s.visible = false;
        this.free.push(p.s);
        this.live.splice(i, 1);
      }
    }
  }
  override destroy(): void {
    Ticker.shared.remove(this.tick);
    super.destroy({ children: true });
  }
}

// A small tiling noise texture for the heat shimmer.
let noise: Texture | null = null;
function noiseTexture(): Texture {
  if (!noise) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const img = g.createImageData(64, 64);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const v = 128 + 60 * Math.sin((x / 64) * Math.PI * 4) * Math.cos((y / 64) * Math.PI * 6);
        const i = (y * 64 + x) * 4;
        img.data.set([v, 128 + 50 * Math.sin((y / 64) * Math.PI * 8), 128, 255], i);
      }
    g.putImageData(img, 0, 0);
    noise = Texture.from(c);
    noise.source.addressMode = 'repeat';
  }
  return noise;
}

const sprite = (art: Art, name: SpriteName, w: number): Sprite => {
  const s = new Sprite(art.tex(name));
  s.width = w;
  s.height = (w * s.texture.height) / s.texture.width;
  return s;
};

// ---- toaster ----
/** Toaster: body 166 px wide. Put the toast in `slot` (behind the body) at slot-local coordinates. */
export class ToasterView extends Container {
  readonly slot = new Container();
  readonly body: Sprite;
  private readonly glow: Sprite;
  private readonly dial: Sprite;
  private readonly lever: Sprite;
  private readonly heat = new Container();
  private readonly steam: Particles;
  private readonly shimmer: Sprite;
  private hot = false;
  private t = 0;
  private readonly tick = (tk: Ticker): void => this.step(tk.deltaMS / 1000);

  constructor(art: Art) {
    super();
    this.body = sprite(art, 'toaster-body', 166);
    this.glow = sprite(art, 'toaster-glow', 166);
    this.glow.alpha = 0;
    // the dial sits on the cream disc at (52,74) of the 160x120 body; the lever runs in the groove at x 140
    this.dial = sprite(art, 'toaster-dial', 44);
    this.dial.anchor.set(0.5);
    this.dial.position.set(54, 77);
    this.lever = sprite(art, 'toaster-lever', 34);
    this.lever.position.set(128, 23);
    this.steam = new Particles(art.tex('steam'));
    this.shimmer = new Sprite(noiseTexture());
    this.shimmer.renderable = false;
    this.heat.addChild(this.steam, this.shimmer);
    this.heat.filters = [new DisplacementFilter({ sprite: this.shimmer, scale: 6 })];
    this.addChild(this.slot, this.body, this.glow, this.dial, this.lever, this.heat);
    Ticker.shared.add(this.tick);
  }

  setDial(turn: number): Promise<void> {
    const r0 = this.dial.rotation;
    return tween(DUR.base, (k) => (this.dial.rotation = lerp(r0, turn, k)), EASE.spring);
  }
  setLever(down: boolean): Promise<void> {
    const y0 = this.lever.y;
    return tween(down ? DUR.fast : DUR.base, (k) => (this.lever.y = lerp(y0, down ? 75 : 23, k)), down ? EASE.in : EASE.spring);
  }
  /** Glow and heat shimmer on or off. */
  heating(on: boolean): void {
    this.hot = on;
    if (!on) void tween(DUR.base, (k) => (this.glow.alpha *= 1 - k));
  }
  /** The ding: a little hop. */
  ding(): Promise<void> {
    const y0 = this.y;
    return tween(500, (k) => {
      this.y = y0 - Math.sin(k * Math.PI * 3) * (1 - k) * 4;
      this.rotation = Math.sin(k * Math.PI * 4) * (1 - k) * 0.03;
    }, EASE.linear);
  }
  private step(dt: number): void {
    this.t += dt;
    this.shimmer.y -= dt * 20;
    if (!this.hot) return;
    this.glow.alpha = 0.75 + 0.25 * Math.sin(this.t * 5);
    if (Math.random() < dt * 3) for (const x of [49, 107]) this.steam.spawn(x + Math.random() * 10 - 5, 6, { vy: -24, vx: Math.random() * 6 - 3, life: 1.5, grow: 0.25, alpha: 0.4, size: 0.55 });
  }
  override destroy(): void {
    Ticker.shared.remove(this.tick);
    super.destroy({ children: true });
  }
}

// ---- egg in the pan ----
const BUBBLES: [number, number][] = [[4, 30], [12, 8], [52, 6], [62, 34], [44, 60], [10, 52], [30, 2], [64, 50]];
/** An egg cooking in its pan, 68 px. Stages crossfade; bubbles and wobble run while it fries. */
export class PanEgg extends Container {
  private readonly stages: Record<'frying' | EggState, Sprite>;
  private readonly wobble = new Container();
  private readonly bubbles = new Container();
  private readonly steam: Particles;
  private stage: 'frying' | EggState | null = null;
  private frying = false;
  private t = 0;
  /** Called every frame while frying with 0..1, how hot it sounds; hook a sizzle loop's volume to it. */
  onIntensity: ((v: number) => void) | null = null;
  private readonly tick = (tk: Ticker): void => this.step(tk.deltaMS / 1000);

  constructor(private readonly art: Art) {
    super();
    this.stages = {
      frying: sprite(art, 'egg-frying', 68),
      ready: sprite(art, 'egg-ready', 68),
      crispy: sprite(art, 'egg-crispy', 68),
      burnt: sprite(art, 'egg-burnt', 68),
    };
    for (const s of Object.values(this.stages)) s.alpha = 0;
    // scale about the yolk, so the wobble keeps it in place
    this.wobble.pivot.set(35, 32);
    this.wobble.position.set(35, 32);
    this.wobble.addChild(...Object.values(this.stages), this.bubbles);
    for (const [x, y] of BUBBLES) this.bubbles.addChild(new Graphics().circle(x + 3, y + 3, 3.5).fill(0xfffdf7)).alpha = 0;
    this.steam = new Particles(art.tex('steam'));
    this.addChild(this.wobble, this.steam);
    Ticker.shared.add(this.tick);
  }

  /** Crack an egg over the pan: it taps twice, the shells fly off, the white lands and spreads. */
  async crack(layer: Container, fromX: number, fromY: number): Promise<void> {
    const whole = sprite(this.art, 'egg-whole', 36);
    whole.anchor.set(0.5, 1);
    const g = this.getGlobalPosition();
    const local = layer.toLocal(g);
    whole.position.set(fromX, fromY);
    layer.addChild(whole);
    await moveTo(whole, local.x + 35, local.y - 6, 1, DUR.slow, { arc: 30 });
    for (const dy of [5, 4]) await tween(240, (k) => (whole.y = local.y - 6 + Math.sin(k * Math.PI) * dy), EASE.inOut);
    whole.destroy();
    if (this.destroyed) return; // The player can remove the egg mid-crack.
    const shells = [-1, 1].map((side) => {
      const s = sprite(this.art, 'egg-shell', 30);
      s.anchor.set(0.5);
      s.position.set(local.x + 35 + side * 8, local.y - 2);
      if (side > 0) s.scale.x *= -1;
      return layer.addChild(s);
    });
    const sx = shells.map((s) => s.x);
    void tween(DUR.slow, (k) => shells.forEach((s, i) => {
      s.x = sx[i]! + (i ? 1 : -1) * 22 * k;
      s.y = local.y - 2 - 14 * Math.sin(k * Math.PI * 0.8);
      s.rotation = (i ? 1 : -1) * 0.9 * k;
      s.alpha = 1 - k;
    }), EASE.out).then(() => shells.forEach((s) => s.destroy()));
    // the white lands and spreads
    const f = this.stages.frying;
    this.wobble.scale.set(0.25);
    f.alpha = 1;
    this.stage = 'frying';
    await tween(DUR.slow, (k) => {
      if (!this.destroyed) this.wobble.scale.set(lerp(0.25, 1, k) * (1 + 0.06 * Math.sin(k * Math.PI)));
    }, EASE.out);
    if (this.destroyed) return;
    // wobble and bubbles start once it has landed, so they don't fight the landing
    this.frying = true;
  }

  /** Crossfade to the next stage: the new one comes in fully before the old one goes. */
  async setStage(next: EggState, ms = 400): Promise<void> {
    const prev = this.stage ? this.stages[this.stage] : null;
    const n = this.stages[next];
    this.stage = next;
    await tween(ms, (k) => (n.alpha = k));
    if (prev && prev !== n) prev.alpha = 0;
  }

  /** Off the heat: bubbles and steam stop. */
  done(): void {
    this.frying = false;
    void tween(DUR.base, (k) => this.bubbles.children.forEach((b) => (b.alpha *= 1 - k)));
  }

  private step(dt: number): void {
    this.t += dt;
    if (!this.frying) return;
    if (reducedMotion()) {
      // reduced motion: bubbles shown still, no wobble
      this.bubbles.children.forEach((b) => (b.alpha = 0.6));
      this.onIntensity?.(this.stage === 'frying' ? 0.6 : 0.85);
      return;
    }
    // the yolk wobbles; bubbles swell and pop round the edge; steam rises from the back of the pan
    if (!reducedMotion()) this.wobble.scale.set(1 + 0.02 * Math.sin(this.t * 7), 1 - 0.02 * Math.sin(this.t * 7));
    this.bubbles.children.forEach((b, i) => {
      const k = (this.t * 0.9 + i * 0.13) % 1;
      b.alpha = Math.sin(k * Math.PI) * 0.9;
      b.scale.set(0.4 + k * 0.8);
    });
    if (Math.random() < dt * 2.5) this.steam.spawn(30 + Math.random() * 20, 4, { vy: -22, vx: Math.random() * 6 - 3, life: 1.8, grow: 0.25, alpha: 0.4, size: 0.6 });
    const heat = this.stage === 'frying' ? 0.5 + 0.3 * Math.min(1, this.t / 4) : this.stage === 'ready' ? 0.85 : 1;
    this.onIntensity?.(heat);
  }
  override destroy(): void {
    Ticker.shared.remove(this.tick);
    super.destroy({ children: true });
  }
}

/** A knife swipe: a bright streak drawn along the cut, then faded. */
export async function swipe(layer: Container, x0: number, y0: number, x1: number, y1: number): Promise<void> {
  const g = layer.addChild(new Graphics());
  await tween(380, (k) => {
    g.clear()
      .moveTo(x0, y0)
      .lineTo(lerp(x0, x1, Math.min(1, k / 0.6)), lerp(y0, y1, Math.min(1, k / 0.6)))
      .stroke({ width: 4, color: 0xfffaf2, cap: 'round', alpha: k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4 });
  }, EASE.out);
  g.destroy();
}

/** Send a plate up: a small dip, then up and away, as one container so nothing ghosts. */
export function sendUp(group: Container, dy = -420): Promise<void> {
  const y0 = group.y;
  return tween(DUR.slow, (k) => {
    group.y = y0 + (k < 0.2 ? 6 * (k / 0.2) : lerp(6, dy, (k - 0.2) / 0.8));
    // gone before it reaches the stove's row, so it never passes in front of the appliances
    group.alpha = 1 - Math.min(1, Math.max(0, (k - 0.15) / 0.3));
  }, EASE.in);
}
