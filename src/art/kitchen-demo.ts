// Plays one order end to end with the art kit's layers and motion.css: bread to toaster, toast, pop,
// butter rubbed on, egg fried and placed, cheese melts over it, cut, plate sent up.
// Dev only: npm run dev, then /src/art/kitchen-demo.html. Layout is a fixed 844x390 world, scaled to fit.
import { sprites, toastLayers, type SpriteName } from './index';

const world = document.getElementById('world') as HTMLDivElement;
const frame = document.getElementById('frame') as HTMLDivElement;
new ResizeObserver(() => (world.style.transform = `scale(${frame.clientWidth / 844})`)).observe(frame);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const img = (name: SpriteName, cls = '', style = ''): string => `<img class="${cls}" src="${sprites[name]}" alt="" style="${style}">`;
const box = (x: number, y: number, w: number, h: number): string => `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;

// The order: butter, a fried egg, cheese melted over it. toastLayers gives the stack; the demo swaps the spread
// for a canvas it paints into, and starts the toppings hidden. The cut needs two copies, one per half.
const ORDER = toastLayers({ doneness: 0, spread: 'butter', toppings: [{ kind: 'egg', state: 'ready' }, { kind: 'cheese' }], seed: 4 });
const stack = (): string =>
  `<div class="toast" style="width:120px">` +
  ORDER.map(({ cls, sprite }) => {
    if (cls === 'toast-spread') return `<canvas class="canvas" width="240" height="240"></canvas>`;
    if (sprite.startsWith('topping-egg')) return img(sprite, 'egg-top hide fade');
    if (sprite.startsWith('cheese')) return `<div class="cheese hide">${img('cheese-slice', 'gt-melt-from', 'position:absolute;inset:0;width:100%')}${img(sprite, 'gt-melt-to', 'position:absolute;inset:0;width:100%')}</div>`;
    return img(sprite, cls);
  }).join('') +
  `</div>`;
const half = (side: string): string => `<div class="half ${side}">${img('bread-cutface', 'cutface')}${stack()}</div>`;

function build(): void {
  world.innerHTML =
    `<div class="wall" style="background-image:url(&quot;${sprites['kitchen-wall']}&quot;)"></div>` +
    // toast travels on its own layer, under the bin and toaster until it pops
    `<div id="toast" class="carry gt-carry hide fade" style="z-index:2"><div class="lift"><div class="toast-cut" id="cut" style="position:relative">${half('a')}${half('b')}</div></div></div>` +
    img('bin-bread', '', `${box(10, 55, 118, 108)};z-index:3`) +
    `<div id="toaster" class="group" style="${box(150, 40, 166, 124.5)};z-index:3">` +
    `<div id="tsteam" class="hide fade">${img('steam', 'gt-rise', box(30, -62, 30, 60))}${img('steam', 'gt-rise', box(40, -70, 30, 60) + ';animation-delay:.6s')}</div>` +
    img('toaster-body', '', box(0, 0, 166, 124.5)) +
    `<div id="glow" class="hide fade">${img('toaster-glow', 'gt-glow', box(0, 0, 166, 124.5))}</div>` +
    `<img id="dial" src="${sprites['toaster-dial']}" alt="" style="${box(32, 55, 44, 44)};transition:transform var(--dur) var(--ease-spring)">` +
    `<img id="lever" class="gt-lever" src="${sprites['toaster-lever']}" alt="" style="${box(128, 23, 34, 25.5)};--lever-travel:52px">` +
    `</div>` +
    img('carton', '', `${box(336, 70, 103, 86)};z-index:3`) +
    img('stove', '', `${box(455, 34, 207, 124)};z-index:3`) +
    img('pan', '', `${box(464, 42, 95, 95)};z-index:3`) +
    img('pan', '', `${box(557, 42, 95, 95)};z-index:3`) +
    `<div id="pegg" class="carry gt-carry" style="z-index:4;transform:translate(476px,56px)"><div class="hop"><div class="gt-wobble" style="width:68px;height:68px;position:relative">` +
    img('egg-frying', 'gt-state', box(0, 0, 68, 68) + ';position:absolute') +
    img('egg-ready', 'gt-state', box(0, 0, 68, 68) + ';position:absolute') +
    `<div id="bubs" class="hide fade">` +
    [[4, 30], [12, 8], [52, 6], [62, 34], [44, 60], [10, 52]].map(([x, y], i) => `<span class="bub gt-bubble" style="left:${x}px;top:${y}px;animation-delay:${i * 0.18}s"></span>`).join('') +
    `</div>` +
    `</div></div></div>` +
    `<div id="psteam" class="hide fade" style="z-index:5;left:490px;top:-8px">${img('steam', 'gt-rise', box(0, 0, 30, 60))}${img('steam', 'gt-rise', box(16, 6, 30, 60) + ';animation-delay:.8s')}</div>` +
    `<div id="whole" class="carry gt-carry hide" style="z-index:6;transform:translate(372px,62px)"><div class="tap">${img('egg-whole', '', box(0, 0, 36, 42))}</div></div>` +
    `<div id="shells" class="hide" style="z-index:6;left:492px;top:34px">${img('egg-shell', '', box(-14, 0, 30, 20))}${img('egg-shell', '', box(20, 0, 30, 20))}</div>` +
    img('tub-butter', '', `${box(680, 62, 80, 80)};z-index:3`) +
    img('cheese', '', `${box(772, 82, 58, 46)};z-index:3`) +
    `<img id="plate" src="${sprites.plate}" alt="" style="${box(285, 222, 230, 159.5)};z-index:4">` +
    `<div id="streak" class="streak hide" style="z-index:9;left:352px;top:240px;width:138px;transform-origin:0 50%;rotate:45deg"></div>` +
    `<div id="knife" class="carry gt-carry" style="z-index:8;transform:translate(700px,150px)">${img('knife', '', box(0, 0, 60, 60))}</div>` +
    `<div id="cap"></div><button id="replay" type="button">Replay</button>`;
  document.getElementById('replay')!.onclick = () => void play();
}

const $ = (id: string): HTMLElement => document.getElementById(id)!;
const $$ = (sel: string): HTMLElement[] => [...world.querySelectorAll<HTMLElement>(sel)];
const at = (el: HTMLElement, x: number, y: number, s = 1): void => void (el.style.transform = `translate(${x}px,${y}px) scale(${s})`);
const show = (el: HTMLElement, on = true): void => void el.classList.toggle('hide', !on);
// Restart a keyframe animation class on an element.
const replayClass = (el: HTMLElement, cls: string): void => {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
};

let run = 0;
const wait = (ms: number, id: number): Promise<void> =>
  new Promise((res, rej) => setTimeout(() => (id === run ? res() : rej(new Error('replayed'))), reduced ? Math.min(ms, 120) : ms));

// Butter: paint coverage under the knife, then reveal the butter texture through it.
async function rub(id: number): Promise<void> {
  const tex = new Image();
  tex.src = sprites['spread-butter'];
  await tex.decode();
  const mask = document.createElement('canvas');
  mask.width = mask.height = 240;
  const m = mask.getContext('2d')!;
  const canvases = $$('.toast canvas') as unknown as HTMLCanvasElement[];
  const knife = $('knife');
  knife.style.transition = 'none';
  // zigzag over the crumb, in toast units (1 unit = 1 px here, 2 canvas px)
  const pts: [number, number][] = [];
  for (let r = 0; r < 6; r++) {
    const y = 24 + r * 13;
    pts.push(r % 2 ? [86, y] : [24, y], r % 2 ? [24, y] : [86, y]);
  }
  const total = reduced ? 1 : 2200;
  const t0 = performance.now();
  await new Promise<void>((done) => {
    const step = (now: number): void => {
      if (id !== run) return done();
      // a frame's timestamp can predate t0, so clamp at 0
      const k = Math.min(1, Math.max(0, (now - t0) / total));
      const f = k * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(f));
      const [ax, ay] = pts[i]!;
      const [bx, by] = pts[i + 1]!;
      const t = f - i;
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      // a soft brush, so the butter fades into the crumb at its edges
      const px = (x + 10) * 2, py = (y + 10) * 2;
      const brush = m.createRadialGradient(px, py, 6, px, py, 26);
      brush.addColorStop(0, 'rgba(0,0,0,.5)');
      brush.addColorStop(1, 'rgba(0,0,0,0)');
      m.fillStyle = brush;
      m.beginPath();
      m.arc(px, py, 26, 0, Math.PI * 2);
      m.fill();
      for (const c of canvases) {
        const g = c.getContext('2d')!;
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, 240, 240);
        g.drawImage(tex, 0, 0, 240, 240);
        g.globalCompositeOperation = 'destination-in';
        g.drawImage(mask, 0, 0);
      }
      at(knife, 340 + x - 8, 230 + y - 44);
      if (k < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
  knife.style.transition = '';
}

async function play(): Promise<void> {
  const id = ++run;
  build();
  const cap = $('cap');
  const say = (t: string): void => void (cap.textContent = t);
  const toast = $('toast'), cut = $('cut'), toaster = $('toaster'), lever = $('lever');
  const stacks = $$('.toast');
  const setDone = (d: number): void => stacks.forEach((s) => s.style.setProperty('--doneness', String(d)));
  try {
    // 1. bread out of the bin, into the toaster
    say('Bread into the toaster');
    toast.style.transition = 'none';
    at(toast, 40, 90, 0.44);
    void toast.offsetWidth;
    toast.style.transition = '';
    show(toast);
    await wait(50, id);
    at(toast, 40, 10, 0.44);
    await wait(560, id);
    at(toast, 174, -10, 0.44);
    await wait(560, id);
    at(toast, 174, 24, 0.44);
    await wait(500, id);

    // 2. dial to golden, lever down, toasting: glow and shimmer, browning from the crust in
    say('Dial to golden, lever down');
    $('dial').style.transform = 'rotate(70deg)';
    await wait(380, id);
    lever.classList.add('is-down');
    at(toast, 174, 38, 0.44);
    await wait(200, id);
    show($('glow'));
    show($('tsteam'));
    stacks.forEach((s) => {
      s.style.transition = reduced ? 'none' : '--doneness 7000ms linear';
    });
    setDone(0.65);

    // 3. meanwhile, crack an egg into the pan
    await wait(500, id);
    say('Meanwhile: crack an egg into the pan');
    const whole = $('whole');
    show(whole);
    at(whole, 494, 8);
    await wait(600, id);
    replayClass(whole.firstElementChild as HTMLElement, 'gt-tap');
    await wait(560, id);
    show(whole, false);
    const shells = $('shells');
    show(shells);
    const [l, r] = [...shells.querySelectorAll('img')] as HTMLElement[];
    l!.classList.add('gt-shell-l');
    r!.classList.add('gt-shell-r');
    const fry = $$('#pegg .gt-state');
    fry[0]!.classList.add('is-on', 'gt-spread');
    show($('bubs'));
    show($('psteam'));
    await wait(1400, id);
    say('The white sets, the edges bubble');
    await wait(1800, id);
    fry[1]!.classList.add('is-on');
    fry[0]!.classList.remove('is-on');
    await wait(900, id);
    show($('bubs'), false);
    say('Egg ready');
    await wait(1400, id);

    // 4. ding: lever up, toaster hops, toast springs out with crumbs
    say('Ding!');
    stacks.forEach((s) => (s.style.transition = 'none'));
    setDone(0.65);
    show($('glow'), false);
    show($('tsteam'), false);
    lever.classList.remove('is-down');
    replayClass(toaster, 'gt-ding');
    toast.classList.add('gt-spring');
    at(toast, 174, -6, 0.44);
    for (let i = 0; i < 6; i++) {
      const c = document.createElement('img');
      c.src = sprites.crumb;
      c.className = 'gt-crumb';
      c.style.cssText = `${box(194 + i * 3, 44, 7, 7)};z-index:7;--dx:${(i - 2.5) * 14}px;--dy:${-28 - (i % 3) * 10}px;animation-delay:${i * 30}ms`;
      world.appendChild(c);
    }
    await wait(700, id);
    toast.classList.remove('gt-spring');

    // 5. onto the plate
    say('Onto a plate');
    toast.style.zIndex = '6';
    at(toast, 340, 230, 1);
    await wait(700, id);

    // 6. butter, rubbed on with the knife
    say('Butter: rub every corner');
    const knife = $('knife');
    at(knife, 700, 40);
    await wait(500, id);
    at(knife, 360, 190);
    await wait(560, id);
    await rub(id);
    at(knife, 700, 150);
    await wait(400, id);

    // 7. egg from the pan onto the toast
    say('Egg on top');
    show($('psteam'), false);
    const pegg = $('pegg');
    replayClass(pegg.firstElementChild as HTMLElement, 'gt-hop');
    at(pegg, 402 - 35 * 1.3, 290 - 32 * 1.3, 1.3);
    await wait(560, id);
    $$('.egg-top').forEach((e) => show(e));
    pegg.style.opacity = '0';
    await wait(700, id);

    // 8. cheese on, and it melts over the egg, bulging around the yolk
    say('Cheese on top');
    $$('.cheese').forEach((c) => {
      show(c);
      replayClass(c, 'gt-drop-in');
    });
    await wait(900, id);
    say('It melts around the yolk');
    $$('.cheese').forEach((c) => c.classList.add('is-melted'));
    await wait(1400, id);

    // 9. cut diagonally: knife swipe, the halves part, everything on top is cut too
    say('Cut: two triangles');
    at(knife, 346, 186);
    await wait(420, id);
    knife.style.transition = 'transform 380ms var(--ease-out)';
    at(knife, 462, 302);
    replayClass($('streak'), 'gt-swipe');
    show($('streak'));
    await wait(400, id);
    knife.style.transition = '';
    cut.classList.add('tri');
    void cut.offsetWidth;
    cut.classList.add('is-open');
    await wait(300, id);
    at(knife, 700, 150);
    await wait(900, id);

    // 10. send it up to the counter
    say('Swipe up: order sent');
    const plate = $('plate');
    for (const el of [plate, toast.firstElementChild as HTMLElement]) {
      el.style.setProperty('--send-y', '-420px');
      el.classList.add('gt-send-up');
    }
    await wait(900, id);
    say('Order up!');
  } catch {
    // replay started a new run; this one stops here
  }
}

void play();
