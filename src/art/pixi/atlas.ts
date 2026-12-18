// Loads the sprite atlases for the Pixi play area and hands out textures by sprite name.
// The atlases are built from the SVG sprites by `npm run atlas` (src/art/build-atlas.mjs).
import { Assets, Spritesheet, type Renderer, type SpritesheetData, type Texture } from 'pixi.js';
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
  const pages = Object.entries(sheets).filter(([path]) => path.endsWith(`@${scale}x.json`));
  await Promise.all(
    pages.map(async ([path, data]) => {
      const url = images[path.replace(/\.json$/, '.webp')];
      if (!url) throw new Error(`art: no image for ${path}; run npm run atlas`);
      const sheet = new Spritesheet(await Assets.load<Texture>(url), data);
      await sheet.parse();
      for (const [name, t] of Object.entries(sheet.textures)) textures.set(name, t);
    }),
  );
  return {
    scale,
    renderer,
    tex(name) {
      const t = textures.get(name);
      if (!t) throw new Error(`art: ${name} is not in the atlas; run npm run atlas`);
      return t;
    },
  };
}
