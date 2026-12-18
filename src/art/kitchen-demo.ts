// Plays one order end to end in the Pixi kitchen: bread to toaster, toast, pop, butter rubbed on,
// egg fried and placed, cheese melting over it, a diagonal cut, plate sent up.
// Dev only: npm run dev, then /src/art/kitchen-demo.html. The world is 844x390, scaled to fit.
import { Application, Container, Sprite, TilingSprite } from 'pixi.js';
import './tokens.css';
import { loadArt, type Art } from './pixi/atlas';
import { DishView } from './pixi/dish';
import { DUR, EASE, PanEgg, Particles, ToasterView, lerp, moveTo, reducedMotion, sendUp, swipe, tween, wait } from './pixi/fx';
import type { SpriteName } from './index';
import { play as sfx, preload, unlockAudio, type Playing } from './sfx';

const W = 844, H = 390;
const frame = document.getElementById('frame')!;
const cap = document.getElementById('cap')!;
const app = new Application();
let art!: Art;
async function boot(): Promise<void> {
  await app.init({ width: W, height: H, resolution: Math.min(devicePixelRatio, 2), autoDensity: true, antialias: true, backgroundAlpha: 0 });
  frame.prepend(app.canvas);
  art = await loadArt(app.renderer, 'kitchen');
  app.stage.sortableChildren = true;
  await play();
}

const put = (a: Art, name: SpriteName, x: number, y: number, w: number, z = 3): Sprite => {
  const s = new Sprite(a.tex(name));
  s.position.set(x, y);
  s.width = w;
  s.height = (w * s.texture.height) / s.texture.width;
  s.zIndex = z;
  return app.stage.addChild(s);
};

// A replay starts a new run; the old one stops at its next step.
let run = 0;
const ABORT = new Error('replayed');
const loops: Playing[] = [];

async function play(): Promise<void> {
  const id = ++run;
  loops.splice(0).forEach((l) => l.stop());
  app.stage.removeChildren().forEach((c) => c.destroy({ children: true }));
  const step = async (p: Promise<void>): Promise<void> => {
    await p;
    if (id !== run) throw ABORT;
  };
  const say = (t: string): void => void (cap.textContent = t);

  // ---- the counter ----
  const wall = new TilingSprite({ texture: art.tex('kitchen-wall'), width: W, height: H });
  wall.tileScale.set(H / art.tex('kitchen-wall').height);
  app.stage.addChild(wall);
  put(art, 'bin-bread', 10, 55, 118);
  const toaster = app.stage.addChild(new ToasterView(art));
  toaster.position.set(150, 40);
  toaster.zIndex = 3;
  put(art, 'carton', 336, 70, 103);
  put(art, 'stove', 455, 34, 207);
  put(art, 'pan', 464, 42, 95);
  put(art, 'pan', 557, 42, 95);
  const egg = app.stage.addChild(new PanEgg(art));
  egg.position.set(476, 56);
  egg.zIndex = 4;
  put(art, 'tub-butter', 680, 62, 80);
  put(art, 'cheese', 772, 82, 58);
  // plate and everything on it move as one group, so the send-up never ghosts
  const plateGroup = app.stage.addChild(new Container());
  plateGroup.zIndex = 5;
  const plate = new Sprite(art.tex('plate'));
  plate.position.set(285, 222);
  plate.width = 230;
  plate.height = 159.5;
  plateGroup.addChild(plate);
  const knife = put(art, 'knife', 700, 150, 60, 8);
  const fx = app.stage.addChild(new Container());
  fx.zIndex = 9;
  const crumbs = fx.addChild(new Particles(art.tex('crumb')));

  // The toast: a DishView in a holder whose (x, y, scale) is its 120-unit box on screen.
  const holder = app.stage.addChild(new Container());
  holder.zIndex = 2;
  const dish = holder.addChild(new DishView(art, { doneness: 0, spread: 'butter', seed: 4 }));
  dish.position.set(10, 10);
  holder.position.set(40, 90);
  holder.scale.set(0.44);
  holder.alpha = 0;

  try {
    // 1. bread out of the bin, into the toaster slot (behind the body); it stays on screen throughout
    say('Bread into the toaster');
    await step(tween(DUR.base, (k) => (holder.alpha = k)));
    await step(moveTo(holder, 40, 14, 0.44));
    await step(moveTo(holder, 174, 4, 0.44));
    await step(moveTo(holder, 174, 24, 0.44, DUR.base, { ease: EASE.in }));

    // 2. dial to golden, lever down; it glows, shimmers and browns from the crust in
    say('Dial to golden, lever down');
    sfx('tick');
    await step(toaster.setDial(1.2));
    sfx('lever');
    void toaster.setLever(true);
    await step(moveTo(holder, 174, 38, 0.44, DUR.fast, { ease: EASE.in }));
    toaster.heating(true);
    void tween(reducedMotion() ? 0 : 7000, (k) => (dish.doneness = 0.65 * k), EASE.linear);

    // 3. meanwhile, crack an egg over the pan; it sets, bubbles and sizzles
    await step(wait(500));
    say('Meanwhile: crack an egg into the pan');
    const sizzle = sfx('sizzle', { volume: 0.25, loop: true, jitter: 0 });
    loops.push(sizzle);
    egg.onIntensity = (v) => sizzle.setVolume(v * 0.75, 100);
    setTimeout(() => sfx('crack', { volume: 0.9 }), 900);
    await step(egg.crack(fx, 372, 104));
    await step(wait(1400));
    say('The white sets, the edges bubble');
    await step(wait(1400));
    await step(egg.setStage('ready'));
    say('Egg ready');
    await step(wait(900));

    // 4. ding: lever up, the toaster hops, the toast springs out with crumbs
    say('Ding!');
    sfx('ding', { volume: 0.7, jitter: 0 });
    sfx('pop');
    dish.doneness = 0.65;
    toaster.heating(false);
    void toaster.setLever(false);
    void toaster.ding();
    for (let i = 0; i < 7; i++) crumbs.spawn(196 + i * 3, 48, { vx: (i - 3) * 30, vy: -120 - (i % 3) * 30, ay: 420, spin: 6, life: 0.8, size: 0.9 });
    await step(moveTo(holder, 174, 2, 0.44, DUR.slow, { ease: EASE.spring }));

    // 5. onto the plate, arcing clear of the toaster's face
    say('Onto a plate');
    holder.zIndex = 6;
    await step(moveTo(holder, 322, 10, 0.7, 420, { ease: EASE.out }));
    await step(moveTo(holder, 340, 230, 1, DUR.slow, { ease: EASE.inOut }));
    plateGroup.addChild(holder);
    sfx('clink', { volume: 0.5 });

    // 6. butter: dip the knife in the tub, then rub every corner
    say('Butter: rub every corner');
    await step(moveTo(knife, 700, 30, 1, 420));
    await step(moveTo(knife, 704, 58, 1, 260));
    await step(moveTo(knife, 700, 30, 1, 260));
    const sweep = (u: number): [number, number] => [55 - 31 * Math.cos(u * Math.PI * 5), 24 + 65 * u];
    const at = (u: number): void => {
      const [x, y] = sweep(u);
      knife.position.set(340 + 10 + x - 8, 230 + 10 + y - 44);
      dish.paintSpread(x, y);
    };
    await step(moveTo(knife, 340 + 10 + 24 - 8, 230 + 10 + 24 - 44, 1, DUR.slow));
    if (reducedMotion()) {
      dish.fillSpread();
      await step(wait(DUR.hold));
    } else {
      const scrape = sfx('scrape', { volume: 0.7, loop: true, jitter: 0.3 });
      loops.push(scrape);
      await step(tween(2200, at, EASE.inOut));
      scrape.stop(120);
    }
    await step(moveTo(knife, 700, 150, 1, 400));

    // 7. egg from the pan onto the toast: carried above the plate, landed, then crossfaded into the dish's own egg
    say('Egg on top');
    egg.done();
    sizzle.stop(300);
    egg.zIndex = 9;
    // the yolk lands on the dish's yolk at slice (52, 50): holder (340, 230) + dish offset 10
    await step(moveTo(egg, 402 - 35 * 1.3, 290 - 32 * 1.3, 1.3, DUR.slow, { arc: 40 }));
    dish.addTopping({ kind: 'egg', state: 'ready' });
    sfx('plop', { volume: 0.5, pitch: 1.3 });
    await step(tween(DUR.base, (k) => (egg.alpha = 1 - k)));

    // 8. cheese drops on and melts over the egg, bulging round the yolk
    say('Cheese on top');
    // the slice appears above the toast and lands opaque, its own contact shadow under it
    const slice = put(art, 'cheese-slice', 340, 130, 120, 7);
    slice.alpha = 0;
    await step(tween(DUR.base, (k) => {
      slice.alpha = Math.min(1, k * 4);
      slice.y = lerp(130, 230, k);
    }, EASE.in));
    sfx('plop');
    dish.addTopping({ kind: 'cheese' });
    slice.destroy();
    say('It melts around the yolk');
    await step(tween(1500, (k) => (dish.melt = k), EASE.inOut));

    // 9. cut diagonally: the knife swipes, the halves part, every topping is cut with the bread
    say('Cut: two triangles');
    await step(moveTo(knife, 346, 186, 1, 420));
    sfx('crunch');
    void moveTo(knife, 462, 302, 1, 380, { ease: EASE.out });
    await step(swipe(fx, 352, 240, 450, 338));
    dish.setCut('tri');
    await step(tween(DUR.slow, (k) => (dish.open = k), EASE.spring));
    await step(moveTo(knife, 700, 150, 1, 400));

    // 10. send it up to the counter
    say('Swipe up: order sent');
    sfx('clink', { volume: 0.6, pitch: 1.1 });
    await step(sendUp(plateGroup));
    say('Order up!');
    sfx('chirp');
    setTimeout(() => sfx('coin'), 250);
  } catch (e) {
    if (e !== ABORT) throw e;
  }
}

document.getElementById('replay')!.onclick = () => void play();
// browsers keep audio locked until a tap, so sound starts from this button
document.getElementById('sound')!.onclick = () => {
  unlockAudio();
  void preload().then(() => play());
};
void boot();
