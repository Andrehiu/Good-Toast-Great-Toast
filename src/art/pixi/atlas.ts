// Loads the sprite atlases for the Pixi play area in stages and hands out textures by sprite name.
// The atlases are built from the SVG sprites by `npm run atlas` (src/art/build-atlas.mjs).
import { Assets, Container, DisplacementFilter, Graphics, RenderTexture, Sprite, Spritesheet, Texture, type Renderer, type SpritesheetData } from 'pixi.js';
import type { SpriteName } from '../index';

type Sheet = SpritesheetData & { meta: { stage?: Stage } };
const sheets = import.meta.glob<Sheet>('../atlas/*-*x.json', { eager: true, import: 'default' });
const images = import.meta.glob<string>('../atlas/*.webp', { eager: true, query: '?url', import: 'default' });

/** counter: the counter screen and the everyday customers, loaded first. kitchen: everything cooked and assembled.
 *  regulars: fox, owl and panda, needed only once they unlock. */
export type Stage = 'counter' | 'kitchen' | 'regulars';
export type AtlasScale = 1 | 1.5 | 2;

export interface Art {
  scale: AtlasScale;
  renderer: Renderer;
  /** Load another stage's pages (once; later calls return the same promise). */
  load(stage: Stage): Promise<void>;
  loaded(stage: Stage): boolean;
  tex(name: SpriteName): Texture;
}

/** The atlas scale for a device: 1x on low-density screens, 1.5x up to a pixel ratio of 2.5, 2x above. */
export const atlasScale = (pixelRatio: number): AtlasScale => (pixelRatio <= 1 ? 1 : pixelRatio < 2.5 ? 1.5 : 2);

/**
 * Load the first stage (default: the counter) at the device's scale and return the art handle.
 * Then start the rest behind it: `void art.load('kitchen')`. Call once, after the Pixi app has started.
 */
export async function loadArt(renderer: Renderer, first: Stage = 'counter', pixelRatio = devicePixelRatio): Promise<Art> {
  const scale = atlasScale(pixelRatio);
  const textures = new Map<string, Texture>();
  const stages = new Map<Stage, Promise<void>>();
  const done = new Set<Stage>();
  const art: Art = {
    scale,
    renderer,
    load(stage) {
      let p = stages.get(stage);
      if (!p) {
        p = loadStage(stage, scale, textures)
          .then(() => warmUp(art, stage))
          .then(() => void done.add(stage));
        stages.set(stage, p);
      }
      return p;
    },
    loaded: (stage) => done.has(stage),
    tex(name) {
      const t = textures.get(name);
      if (!t) throw new Error(`art: ${name} isn't loaded; load its stage first, or run npm run atlas`);
      return t;
    },
  };
  await art.load(first);
  return art;
}

async function loadStage(stage: Stage, scale: AtlasScale, into: Map<string, Texture>): Promise<void> {
  const pages = Object.entries(sheets).filter(([path, s]) => path.endsWith(`-${scale}x.json`) && s.meta.stage === stage);
  await Promise.all(
    pages.map(async ([path, data]) => {
      const url = images[path.replace(/\.json$/, '.webp')];
      if (!url) throw new Error(`art: no image for ${path}; run npm run atlas`);
      const sheet = new Spritesheet(await Assets.load<Texture>(url), data);
      await sheet.parse();
      for (const [name, t] of Object.entries(sheet.textures)) into.set(name, t);
    }),
  );
}

// Draw one of everything in a stage once, offscreen and on the canvas, so the GPU uploads the pages and
// compiles its shaders (masks, the shimmer filter, meshes) while loading, instead of stalling mid-order.
async function warmUp(art: Art, stage: Stage): Promise<void> {
  const scene = new Container();
  if (stage === 'kitchen') {
    const [{ DishView }, { ToasterView, PanEgg }] = await Promise.all([import('./dish'), import('./fx')]);
    const dish = scene.addChild(new DishView(art, { doneness: 0.6, spread: 'jam', toppings: [{ kind: 'egg', state: 'ready' }, { kind: 'cheese' }], melt: 0.5, cut: 'tri' }));
    dish.paintSpread(50, 50);
    dish.open = 1;
    scene.addChild(new ToasterView(art)).heating(true);
    scene.addChild(new PanEgg(art));
    scene.addChild(new Sprite(art.tex('kitchen-wall')));
    // the crack and the heat shimmer: their sprites, a particle, and the displacement filter on content
    const { Particles } = await import('./fx');
    for (const name of ['egg-whole', 'egg-shell', 'egg-frying', 'egg-ready', 'crumb'] as const) scene.addChild(new Sprite(art.tex(name)));
    const steam = scene.addChild(new Particles(art.tex('steam')));
    steam.addChild(new Sprite(art.tex('steam')));
    steam.filters = [new DisplacementFilter({ sprite: steam.addChild(new Sprite(Texture.WHITE)), scale: 6 })];
    // a stroked line, like the knife's swipe
    scene.addChild(new Graphics().moveTo(0, 0).lineTo(40, 40).stroke({ width: 4, color: 0xffffff, cap: 'round' }));
  } else {
    scene.addChild(new Sprite(art.tex(stage === 'counter' ? 'customer-bunny-happy' : 'customer-fox-happy')));
    if (stage === 'counter') scene.addChild(new Sprite(art.tex('scene-counter')), new Sprite(art.tex('scene-counter-bar')));
  }
  // masks use the screen's stencil, which an offscreen pass doesn't touch, so draw on the canvas too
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
