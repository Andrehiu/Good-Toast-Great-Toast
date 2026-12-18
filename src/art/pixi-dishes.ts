// Close-ups of every recipe drawn by DishView: whole, cut straight, cut diagonally. Dev only.
import { Application, Sprite, Text } from 'pixi.js';
import type { Topping } from './dish';
import { loadArt } from './pixi/atlas';
import { DishView, type DishLook } from './pixi/dish';

const EGG: Topping = { kind: 'egg', state: 'ready' };
const CHEESE: Topping = { kind: 'cheese' };
const RECIPES: [string, Omit<DishLook, 'doneness'>][] = [
  ['Butter toast', { spread: 'butter', spreadFilled: true }],
  ['Jam toast', { spread: 'jam', spreadFilled: true }],
  ['Sunny toast', { toppings: [EGG] }],
  ['Cheesy toast', { spread: 'butter', spreadFilled: true, toppings: [CHEESE] }],
  ['Egg & cheese', { toppings: [EGG, CHEESE] }],
  ['Avo egg toast', { spread: 'avocado', spreadFilled: true, toppings: [EGG] }],
];

void (async () => {
const app = new Application();
await app.init({ width: 844, height: 1170, background: 0xe8b688, resolution: Math.min(devicePixelRatio, 2), autoDensity: true, antialias: true });
document.body.appendChild(app.canvas);
const art = await loadArt(app.renderer, 'kitchen');
RECIPES.forEach(([name, look], row) => {
  const label = new Text({ text: name, style: { fontFamily: 'Fredoka, system-ui', fontSize: 16, fill: 0x4a2f22, fontWeight: '700' } });
  label.position.set(16 + (row % 2) * 422, 8 + Math.floor(row / 2) * 390);
  app.stage.addChild(label);
  (['whole', 'rect', 'tri'] as const).forEach((cut, i) => {
    const x = 16 + (row % 2) * 422 + i * 136, y = 40 + Math.floor(row / 2) * 390;
    const plate = new Sprite(art.tex('plate'));
    plate.position.set(x, y + 40);
    plate.width = 130;
    plate.height = 90;
    const dish = new DishView(art, { doneness: 0.65, seed: row + i, ...look, ...(cut === 'whole' ? {} : { cut }) });
    dish.position.set(x + 18, y + 8);
    dish.scale.set(94 / 120);
    if (cut !== 'whole') dish.open = 1;
    app.stage.addChild(plate, dish);
  });
});
})();
