// Acceptance check for the cut, on all 12 cut dishes (6 recipes x straight and diagonal).
// Run with the dev server up: npx vite --port 5179, then node src/art/check-cut.mjs
// Each dish is drawn alone on a transparent canvas at 4 px per slice unit, fully open, and checked for:
// 1. No overrun: every opaque pixel that isn't part of a half itself (its cut face) is that half's own silhouette,
//    nudged toward the gap. Shift it back and it lands on the half (within a pixel of rasterisation).
//    So a face can't show where the slice isn't.
// 2. A real gap: every pixel on the gap's centre line, across the whole slice including the top crust, is clear.
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const URL = process.env.ART_URL ?? 'http://localhost:5179/src/art/pixi-dishes.html';
const browser = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
const page = await browser.newPage();
await page.goto(URL);
await page.waitForTimeout(1500);
const pixiUrl = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('/deps/pixi__js.js')));
const results = await page.evaluate(async (pixiUrl) => {
  const PIXI = await import(pixiUrl);
  const { loadArt } = await import('/src/art/pixi/atlas.ts');
  const { DishView } = await import('/src/art/pixi/dish.ts');
  const app = new PIXI.Application();
  await app.init({ width: 64, height: 64, backgroundAlpha: 0, resolution: 1 });
  const art = await loadArt(app.renderer, 'kitchen', 2);
  const S = 4, SIZE = 140 * S, PAD = 20; // local -10..110 plus margin for the halves moving apart
  const EGG = { kind: 'egg', state: 'ready' }, CHEESE = { kind: 'cheese' };
  const recipes = { butter: { spread: 'butter', spreadFilled: true }, jam: { spread: 'jam', spreadFilled: true }, sunny: { toppings: [EGG] }, cheesy: { spread: 'butter', spreadFilled: true, toppings: [CHEESE] }, 'egg & cheese': { toppings: [EGG, CHEESE] }, 'avo egg': { spread: 'avocado', spreadFilled: true, toppings: [EGG] } };
  const grab = (dish) => {
    const holder = new PIXI.Container();
    holder.addChild(dish);
    dish.scale.set(S);
    dish.position.set(PAD * S, PAD * S);
    const rt = PIXI.RenderTexture.create({ width: SIZE, height: SIZE });
    app.renderer.render({ container: holder, target: rt, clear: true });
    const { pixels } = app.renderer.extract.pixels(rt);
    rt.destroy(true);
    return pixels;
  };
  const alpha = (px, x, y) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE ? 0 : px[(Math.round(y) * SIZE + Math.round(x)) * 4 + 3]);
  const out = [];
  for (const [name, look] of Object.entries(recipes)) {
    for (const cut of ['rect', 'tri']) {
      const dish = new DishView(art, { doneness: 0.65, seed: 1, ...look, cut });
      dish.open = 1;
      // the gap test ignores the shared shadow under both halves (the plate is shaded there, not covered)
      const shadow = dish.children[0];
      shadow.visible = false;
      const full = grab(dish);
      // the halves alone: hide each half's face (child 0 of each half root holds it)
      const roots = dish.children.filter((c) => c.visible && c.children.length === 2);
      roots.forEach((r) => (r.children[0].visible = false));
      const halves = grab(dish);
      // each half's face offset, to map face pixels back to their own half
      const faceOffsets = roots.map((r) => r.children[0].children[0].position);
      let overrun = 0;
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          if (alpha(full, x, y) < 128 || alpha(halves, x, y) > 10) continue;
          // a face pixel: shifted back by one half's face offset (rotated with the half), it must land on that half
          const back = faceOffsets.some((o, i) => {
            const r = roots[i].rotation, c = Math.cos(r), s = Math.sin(r);
            const dx = (o.x * c - o.y * s) * S, dy = (o.x * s + o.y * c) * S;
            // within one pixel: the face and the half are masked separately, and on a turned half their edges
            // can rasterise a pixel apart
            for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) if (alpha(halves, x - dx + ox, y - dy + oy) > 10 || alpha(halves, x - dx * 0.5 + ox, y - dy * 0.5 + oy) > 10) return true;
            return false;
          });
          if (!back) overrun++;
        }
      // the gap's centre line across the whole slice (y 2..100 straight, the diagonal for tri), crust included
      let blocked = 0, samples = 0;
      for (let t = 2; t <= 100; t += 0.5) {
        const [ux, uy] = cut === 'rect' ? [50, t] : [t, t];
        samples++;
        if (alpha(full, (ux + PAD + 10) * S - 10 * S, (uy + PAD + 10) * S - 10 * S) > 20) blocked++;
      }
      out.push({ dish: `${name} ${cut}`, overrun, gapBlocked: blocked, gapSamples: samples });
      dish.destroy();
    }
  }
  return out;
}, pixiUrl);
await browser.close();
let fail = 0;
for (const r of results) {
  const ok = r.overrun === 0 && r.gapBlocked === 0;
  if (!ok) fail++;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${r.dish.padEnd(18)} overrun px ${r.overrun}  gap blocked ${r.gapBlocked}/${r.gapSamples}`);
}
console.log(fail ? `${fail} of ${results.length} cut dishes fail` : `all ${results.length} cut dishes pass`);
process.exit(fail ? 1 : 0);
