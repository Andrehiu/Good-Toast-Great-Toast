// Loads the sprite atlases for the Pixi play area and hands out textures by sprite name.
// The atlases are built from the SVG sprites by `npm run atlas` (src/art/build-atlas.mjs).
import { Assets, Container, Graphics, RenderTexture, Sprite, Spritesheet, type Renderer, type SpritesheetData, type Texture } from 'pixi.js';
import type { SpriteName } from '../index';

const sheets = import.meta.glob<SpritesheetData>('../atlas/*.json', { eager: true, import: 'default' });
const images = import.meta.glob<string>('../atlas/*.webp', { eager: true, query: '?url', import: 'default' });

export interface Art {
  /** The atlas scale in use: 2 on high-density screens, else 1. */
  scale: 1 | 2;
  renderer: Renderer;
  tex(name: SpriteName): Texture;
}

/** Pick the atlas scale for a renderer: 2x atlases once the canvas resolution goes over 1. */
export const atlasScale = (resolution: number): 1 | 2 => (resolution > 1 ? 2 : 1);

/** Load every atlas page at the renderer's scale. Call once, after the Pixi app has started. */
export async function loadArt(renderer: Renderer): Promise<Art> {
  const scale = atlasScale(renderer.resolution);
  const textures = new Map<string, Texture>();
  const pages = Object.entries(sheets).filter(([path]) => path.endsWith(`-${scale}x.json`));
  await Promise.all(
    pages.map(async ([path, data]) => {
      const url = images[path.replace(/\.json$/, '.webp')];
      if (!url) throw new Error(`art: no image for ${path}; run npm run atlas`);
      const sheet = new Spritesheet(await Assets.load<Texture>(url), data);
      await sheet.parse();
      for (const [name, t] of Object.entries(sheet.textures)) textures.set(name, t);
    }),
  );
  const art: Art = {
    scale,
    renderer,
    tex(name) {
      const t = textures.get(name);
      if (!t) throw new Error(`art: ${name} is not in the atlas; run npm run atlas`);
      return t;
    },
  };
  await warmUp(art);
  return art;
}

// Draw one of everything offscreen once, so the GPU compiles its shaders (masks, the shimmer filter,
// meshes) and uploads every atlas page now, during loading, instead of stalling a frame mid-order.
async function warmUp(art: Art): Promise<void> {
  const [{ DishView }, { ToasterView, PanEgg }] = await Promise.all([import('./dish'), import('./fx')]);
  const scene = new Container();
  const dish = scene.addChild(new DishView(art, { doneness: 0.6, spread: 'jam', toppings: [{ kind: 'egg', state: 'ready' }, { kind: 'cheese' }], melt: 0.5, cut: 'tri' }));
  dish.paintSpread(50, 50);
  dish.open = 1;
  const toaster = scene.addChild(new ToasterView(art));
  toaster.heating(true);
  scene.addChild(new PanEgg(art));
  for (const name of ['customer-bunny-happy', 'kitchen-wall', 'scene-counter', 'scene-counter-bar'] as const) scene.addChild(new Sprite(art.tex(name)));
  // a stroked line, like the knife's swipe
  scene.addChild(new Graphics().moveTo(0, 0).lineTo(40, 40).stroke({ width: 4, color: 0xffffff, cap: 'round' }));
  // offscreen and on the canvas itself: masks use the screen's stencil, which an offscreen pass doesn't touch
  const target = RenderTexture.create({ width: 64, height: 64 });
  art.renderer.render({ container: scene, target });
  scene.alpha = 0.001;
  art.renderer.render({ container: scene });
  // browsers finish compiling shaders in the background; drawing again a frame later waits for that here
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  art.renderer.render({ container: scene });
  target.destroy(true);
  scene.destroy({ children: true });
}
