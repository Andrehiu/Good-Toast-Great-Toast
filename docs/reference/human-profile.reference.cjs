// Human player profile: reusable input model. Everything a bot does too perfectly is made human here.
// Units: px, ms. Profiles are tuned from common touch-UX figures (thumb contact error ~3-8 px, reaction 250-1200 ms), not measured on Andre's phone.
exports.PROFILES = {
  beginner: {
    name: 'beginner',
    reactMs: [600, 1400],        // pause before each new action (reading, finding the thing)
    readMs: [1800, 3500],        // extra pause when new text/hint/customer appears
    tapHoldMs: [80, 160],
    aimSigma: 7,                 // px scatter of where the thumb lands vs intended point
    aimBias: [0, 4],             // thumbs land a little low
    dragSpeed: [320, 560],       // px/s average
    curve: [0.05, 0.16],         // path bow as fraction of length
    overshootP: 0.3, overshootPx: [8, 18],
    missP: 0.12, missPx: [25, 45], // chance a drag is released clearly off target
    hz: 60,
  },
  practised: {
    name: 'practised',
    reactMs: [220, 450],
    readMs: [300, 700],
    tapHoldMs: [60, 110],
    aimSigma: 3.5,
    aimBias: [0, 2],
    dragSpeed: [700, 1250],
    curve: [0.02, 0.09],
    overshootP: 0.1, overshootPx: [4, 9],
    missP: 0.03, missPx: [20, 35],
    hz: 60,
  },
};

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

exports.Human = class Human {
  constructor(cdp, page, profile, seed = 1) { this.cdp = cdp; this.page = page; this.p = profile; this.r = rng(seed); this.log = []; }
  u(a, b) { return a + (b - a) * this.r(); }
  range(r) { return this.u(r[0], r[1]); }
  gauss() { return Math.sqrt(-2 * Math.log(1 - this.r())) * Math.cos(2 * Math.PI * this.r()); }
  send(type, pt) { return this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [{ x: pt[0], y: pt[1], radiusX: 12, radiusY: 12, force: 0.6 }] : [] }); }
  sleep(ms) { return this.page.waitForTimeout(ms); }
  think() { return this.sleep(this.range(this.p.reactMs)); }
  read() { return this.sleep(this.range(this.p.readMs)); }
  /** Where the thumb really lands when aiming at pt. */
  aim(pt, sigma = this.p.aimSigma) { return [pt[0] + this.p.aimBias[0] + this.gauss() * sigma, pt[1] + this.p.aimBias[1] + this.gauss() * sigma]; }
  async tap(pt) {
    await this.think();
    const q = this.aim(pt);
    await this.send('touchStart', q); await this.sleep(this.range(this.p.tapHoldMs)); await this.send('touchEnd');
    this.log.push({ kind: 'tap', aim: pt, hit: q });
    return q;
  }
  /** Minimum-jerk speed profile along a bowed path; optional overshoot then correction; sometimes released off target. */
  async drag(a, b, { allowMiss = true } = {}) {
    await this.think();
    const start = this.aim(a, this.p.aimSigma * 0.6);
    let end = this.aim(b);
    let missed = false;
    if (allowMiss && this.r() < this.p.missP) { const ang = this.u(0, 2 * Math.PI), d = this.range(this.p.missPx); end = [end[0] + Math.cos(ang) * d, end[1] + Math.sin(ang) * d]; missed = true; }
    await this.send('touchStart', start);
    await this.sleep(this.u(40, 120)); // grab before moving
    const legs = [[start, end]];
    if (this.r() < this.p.overshootP && !missed) { const dx = end[0] - start[0], dy = end[1] - start[1], L = Math.hypot(dx, dy) || 1, o = this.range(this.p.overshootPx); legs[0] = [start, [end[0] + dx / L * o, end[1] + dy / L * o]]; legs.push([legs[0][1], end]); }
    for (const [p0, p1] of legs) {
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const T = Math.max(120, L / this.range(this.p.dragSpeed) * 1000), n = Math.max(3, Math.round(T / (1000 / this.p.hz)));
      const bow = (this.r() < 0.5 ? -1 : 1) * this.range(this.p.curve) * L, nx = -(p1[1] - p0[1]) / (L || 1), ny = (p1[0] - p0[0]) / (L || 1);
      for (let i = 1; i <= n; i++) {
        const t = i / n, s = 10 * t ** 3 - 15 * t ** 4 + 6 * t ** 5, bw = Math.sin(Math.PI * s) * bow;
        await this.send('touchMove', [p0[0] + (p1[0] - p0[0]) * s + nx * bw + this.gauss() * 0.4, p0[1] + (p1[1] - p0[1]) * s + ny * bw + this.gauss() * 0.4]);
        await this.sleep(1000 / this.p.hz + this.gauss() * 2);
      }
    }
    await this.sleep(this.u(30, 90)); // hover before release
    await this.send('touchEnd');
    this.log.push({ kind: 'drag', from: a, to: b, end, missed });
    return { end, missed };
  }
  /** Back-and-forth spreading stroke over a box, thumb speed, slightly uneven rows. */
  async scribble(box, rows = 6) {
    await this.think();
    let p = this.aim([box.x + box.width * 0.1, box.y + box.height * 0.12], this.p.aimSigma * 0.5);
    await this.send('touchStart', p);
    const speed = this.range(this.p.dragSpeed) * 0.8;
    for (let j = 0; j < rows; j++) {
      const y = box.y + box.height * (0.12 + 0.76 * j / (rows - 1)) + this.gauss() * 2;
      const x1 = j % 2 ? box.x + box.width * (0.05 + this.u(0, 0.1)) : box.x + box.width * (0.9 + this.u(0, 0.08));
      const L = Math.hypot(x1 - p[0], y - p[1]), n = Math.max(3, Math.round(L / speed * this.p.hz));
      const q = p;
      for (let i = 1; i <= n; i++) { const t = i / n; p = [q[0] + (x1 - q[0]) * t, q[1] + (y - q[1]) * t + this.gauss() * 0.8]; await this.send('touchMove', p); await this.sleep(1000 / this.p.hz); }
    }
    await this.send('touchEnd');
  }
};
