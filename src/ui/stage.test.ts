import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, vi } from 'vitest';

const load = vi.fn(async () => undefined);
const loadArt = vi.fn(async (..._args: unknown[]) => ({ load }));
vi.mock('../art/pixi/atlas', () => ({ loadArt }));

test('start-up loads only the kitchen art', async () => {
  vi.stubGlobal('devicePixelRatio', 2);
  const { app, initStage } = await import('./stage');
  vi.spyOn(app, 'init').mockResolvedValue(undefined);
  Object.assign(app, { renderer: { canvas: {} } });
  await initStage({ prepend: vi.fn() } as unknown as HTMLElement);
  expect(loadArt.mock.calls.map((c) => c[1])).toEqual(['kitchen']);
  expect(load).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

test('the kitchen atlases hold every sprite the play area draws, at every scale', () => {
  // Everything src/ui and the Pixi views name, plus the names they build from a recipe.
  const text = ['src/ui/views.ts', 'src/ui/stage.ts', 'src/art/pixi/dish.ts', 'src/art/pixi/fx.ts', 'src/art/dish.ts']
    .map((f) => readFileSync(f, 'utf8')).join('\n');
  const dir = 'src/art/atlas';
  const sheets = readdirSync(dir).filter((f) => /-[\d.]+x\.json$/.test(f))
    .map((f) => ({ f, sheet: JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as { frames: object; meta: { stage: string } } }));
  const all = new Set(sheets.flatMap(({ sheet }) => Object.keys(sheet.frames)));
  const used = [...all].filter((name) => text.includes(`'${name}'`));
  expect(used.length).toBeGreaterThan(20);
  for (const scale of ['1x', '1.5x', '2x']) {
    const kitchen = new Set(sheets.filter(({ f, sheet }) => f.endsWith(`-${scale}.json`) && sheet.meta.stage === 'kitchen')
      .flatMap(({ sheet }) => Object.keys(sheet.frames)));
    expect(used.filter((name) => !kitchen.has(name)), scale).toEqual([]);
    // What is left out is only the old counter screen and the customers, which the hatch shows as page images.
    expect([...all].filter((name) => !kitchen.has(name) && !/^(customer|scene-counter)/.test(name)), scale).toEqual([]);
  }
});
