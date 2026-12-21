import { LEVELS } from '../game/content';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, test } from 'vitest';
import { SPRITE_NAMES, sprites } from './index';

const dir = join(__dirname, 'sprites');
const onDisk = readdirSync(dir).filter((f) => f.endsWith('.svg'));

// These frames are staged in the kitchen atlas for the hands-on UI.
const translucent = ['spread-honey', 'spread-cheese-light', 'spread-cheese-half', 'spread-cheese-full'];
const ingredients = [
  ...translucent, 'honey-jar', 'honey-drip', 'cheese-grater', 'spread-banana',
  ...Array.from({ length: 7 }, (_, cut) => 'banana-board-' + cut),
  'avocado-half', 'spread-avocado-halves', 'spread-avocado-chunky', 'spread-avocado',
];

test('every named sprite has a file and every file has a name', () => {
  expect(onDisk.map((f) => f.slice(0, -4)).sort()).toEqual([...new Set([...SPRITE_NAMES, ...ingredients])].sort());
  for (const n of SPRITE_NAMES) expect(sprites[n]).toBeTruthy();
});

test('all sprites together weigh under 150 KB', () => {
  const bytes = onDisk.reduce((sum, f) => sum + statSync(join(dir, f)).size, 0);
  expect(bytes).toBeLessThan(150 * 1024);
});

test('bread-shape takes its colour from code', async () => {
  const { readFileSync } = await import('node:fs');
  expect(readFileSync(join(dir, 'bread-shape.svg'), 'utf8')).toContain('fill="currentColor"');
});

test('cheese laid over an egg wraps the yolk; cheese alone just melts', async () => {
  const { toastLayers } = await import('./index');
  const sprites = (t: Parameters<typeof toastLayers>[0]) => toastLayers(t).map((l) => l.sprite);
  expect(sprites({ doneness: 0.6, toppings: [{ kind: 'egg', state: 'ready' }, { kind: 'cheese' }] }).some((s) => s.startsWith('cheese-on-egg'))).toBe(true);
  expect(sprites({ doneness: 0.6, spread: 'butter', toppings: [{ kind: 'cheese' }] }).some((s) => s.startsWith('cheese-melted'))).toBe(true);
});

test('different seeds give different plates, and layers keep their order', async () => {
  const { toastLayers } = await import('./index');
  const look = { doneness: 0.6, spread: 'avocado', toppings: [{ kind: 'egg', state: 'ready' }] } as const;
  const a = toastLayers({ ...look, seed: 0 }).map((l) => l.sprite);
  const b = toastLayers({ ...look, seed: 1 }).map((l) => l.sprite);
  expect(a).not.toEqual(b);
  const cls = toastLayers({ ...look, seed: 0 }).map((l) => l.cls);
  expect(cls.indexOf('toast-spread')).toBeLessThan(cls.indexOf('toast-crust'));
  expect(cls.indexOf('toast-crust')).toBeLessThan(cls.indexOf('toast-top'));
  expect(cls.at(-1)).toBe('toast-grade');
});

test('every sound has an ogg and an m4a, under 250 KB in all; the café bed is under 150 KB each', async () => {
  const { SOUND_NAMES } = await import('./sfx');
  const audio = join(__dirname, '..', '..', 'public', 'audio');
  let bytes = 0;
  for (const n of SOUND_NAMES) for (const ext of ['ogg', 'm4a']) bytes += statSync(join(audio, `${n}.${ext}`)).size;
  const files = readdirSync(audio).filter((f) => /\.(ogg|m4a)$/.test(f));
  expect(files.length).toBe((SOUND_NAMES.length + 1) * 2); // + the café bed
  expect(bytes).toBeLessThan(250 * 1024);
  for (const ext of ['ogg', 'm4a']) expect(statSync(join(audio, `ambience.${ext}`)).size).toBeLessThan(150 * 1024);
});

test('the texture atlases are up to date with the SVG sprites, at every scale', async () => {
  const { createHash } = await import('node:crypto');
  const { readFileSync } = await import('node:fs');
  const atlasDir = join(__dirname, 'atlas');
  const index = JSON.parse(readFileSync(join(atlasDir, 'index.json'), 'utf8')) as { scales: number[]; domOnly: string[] };
  const want = Object.fromEntries(
    onDisk.map((f) => f.slice(0, -4)).filter((n) => !index.domOnly.includes(n)).map((n) => [n, createHash('sha1').update(readFileSync(join(dir, `${n}.svg`), 'utf8')).digest('hex').slice(0, 12)]),
  );
  expect(index.scales).toEqual([1, 1.5, 2]);
  for (const scale of index.scales) {
    const kitchen = JSON.parse(readFileSync(join(atlasDir, `kitchen-${scale}x.json`), 'utf8'));
    for (const name of ingredients) {
      expect(kitchen.frames[name]?.frame.w, name).toBeGreaterThan(0);
      expect(kitchen.frames[name]?.frame.h, name).toBeGreaterThan(0);
    }
    const got: Record<string, string> = {};
    for (const f of readdirSync(atlasDir).filter((n) => n.endsWith(`-${scale}x.json`))) Object.assign(got, JSON.parse(readFileSync(join(atlasDir, f), 'utf8')).meta.sources);
    expect(got, `atlas ${scale}x is stale: run npm run atlas`).toEqual(want);
  }
});

async function sampleToast() {
  const { chromium } = await import('playwright');
  const { existsSync, readFileSync } = await import('node:fs');
  const local = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch(existsSync(local) ? { executablePath: local } : {});
  try {
    const page = await browser.newPage();
    const layers = ['bread-slice', 'bread-brown-edge', 'bread-brown-fill', 'bread-crumb', 'spread-butter', ...translucent];
    const urls = layers.map(name => 'data:image/svg+xml;base64,' + readFileSync(join(dir, name + '.svg'), 'base64'));
    return await page.evaluate(async ({ urls, levels }) => {
      const images = await Promise.all(urls.map(async src => {
        const img = new Image();
        img.src = src;
        await img.decode();
        return img;
      }));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 120;
      const ctx = canvas.getContext('2d')!;
      // Average the centre to avoid testing a single crumb or specular highlight.
      function centre() {
        const pixels = ctx.getImageData(35, 35, 50, 50).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          r += pixels[i]!;
          g += pixels[i + 1]!;
          b += pixels[i + 2]!;
        }
        // Both colours are in the red-to-yellow sector of the hue wheel.
        if (!(r > g && g > b)) throw new Error('Unexpected toast hue');
        const hue = 60 * (g - b) / (r - b);
        // Convert mean sRGB to relative luminance before comparing adjacent levels.
        const linear = (sum: number) => {
          const c = sum / (255 * 50 * 50);
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
        return { hue, luminance };
      }
      return levels.map(({ name, target }) => {
        ctx.clearRect(0, 0, 120, 120);
        const d = target / 100;
        // DishView browning alphas at the three pre-char targets.
        [1, Math.min(1, d * 2.5), (d - 0.15) * 1.6, 1].forEach((alpha, i) => {
          ctx.globalAlpha = alpha;
          ctx.drawImage(images[i]!, 0, 0, 120, 120);
        });
        const plain = centre();
        const base = ctx.getImageData(0, 0, 120, 120);
        const topped = images.slice(4).map(layer => {
          ctx.putImageData(base, 0, 0);
          ctx.drawImage(layer, 0, 0, 120, 120);
          return centre();
        });
        return { name, plain, topped };
      });
    }, { urls, levels: LEVELS.slice(1) });
  } finally {
    await browser.close();
  }
}

describe('translucent layers on toasted bread', () => {
  let samples: Awaited<ReturnType<typeof sampleToast>>;
  beforeAll(async () => {
    samples = await sampleToast();
  }, 30000);

  for (const [i, layer] of ['spread-butter', ...translucent].entries()) {
    test(layer + ' shifts the crumb toward yellow at every toasted level', () => {
      for (const { name, plain, topped } of samples) {
        expect(topped[i]!.hue - plain.hue, name).toBeGreaterThanOrEqual(12);
      }
    });

    test(layer + ' preserves the contrast between adjacent toast levels', () => {
      for (let j = 1; j < samples.length; j++) {
        const lighter = samples[j - 1]!;
        const darker = samples[j]!;
        const plainGap = lighter.plain.luminance - darker.plain.luminance;
        const gap = lighter.topped[i]!.luminance - darker.topped[i]!.luminance;
        expect(plainGap).toBeGreaterThan(0);
        expect(gap, lighter.name + ' vs ' + darker.name).toBeGreaterThanOrEqual(0.45 * plainGap);
      }
    });
  }
});
