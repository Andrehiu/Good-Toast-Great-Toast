import { RenderTexture, Texture, type Renderer } from 'pixi.js';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Art } from './atlas';
import { DishView } from './dish';

// No GPU here: the renderer does nothing, and only the life of each render texture is checked.
const art = { scale: 2, renderer: { resolution: 2, render: () => undefined } as unknown as Renderer, load: async () => undefined, loaded: () => true, tex: () => Texture.WHITE } as unknown as Art;

let made: RenderTexture[] = [];
beforeEach(() => {
  made = [];
  const create = RenderTexture.create.bind(RenderTexture);
  vi.spyOn(RenderTexture, 'create').mockImplementation((o) => {
    const t = create(o);
    made.push(t);
    return t;
  });
  vi.spyOn(Texture, 'from').mockReturnValue(Texture.WHITE); // the soft brush, which needs a real canvas
  const context = { createRadialGradient: () => ({ addColorStop: () => undefined }), fillRect: () => undefined };
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => context }) });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('a cut toast frees every render texture it made', () => {
  const dish = new DishView(art, { doneness: 0.5 });
  dish.setCut('tri');
  dish.open = 1;
  expect(made).toHaveLength(3); // spread coverage, the dish, its silhouette
  dish.destroy();
  expect(made.map((t) => t.destroyed)).toEqual([true, true, true]);
});

test('an uncut toast, and one put back whole, free theirs too', () => {
  const plain = new DishView(art, { doneness: 0 });
  plain.destroy();
  const mended = new DishView(art, { doneness: 0.5, cut: 'rect' });
  mended.setCut(null);
  mended.destroy();
  expect(made).toHaveLength(4);
  expect(made.every((t) => t.destroyed)).toBe(true);
});
