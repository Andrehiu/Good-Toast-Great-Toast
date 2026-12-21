import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const lum = (c: RGB): number => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: RGB, b: RGB): number => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
/** `top` at `alpha` over `under`. */
const over = (top: string, alpha: number, under: string): RGB => rgb(top).map((v, i) => v * alpha + rgb(under)[i]! * (1 - alpha)) as RGB;

const INK = '#4a2f22';
const CREAM = '#fffaf2';
const PILL = '#5b3a2c';
const css = readFileSync('src/style.css', 'utf8');
const tokens = readFileSync('src/art/tokens.css', 'utf8');

// text colour, background, what it is. Backgrounds under game art use the lightest and darkest the art puts there.
const PAIRS: [string, RGB, RGB][] = [
  ['pill text', rgb('#fff4e8'), rgb(PILL)],
  ['star rating', rgb('#ffd36b'), rgb(PILL)],
  ['coin gold in pill', rgb('#ffd25e'), rgb(PILL)],
  ['speech bubble', rgb(INK), rgb('#fffdf3')],
  ['reply button', rgb(INK), rgb('#fff3df')],
  ['accept reply', rgb('#ffffff'), rgb('#236656')],
  ['popup button', rgb(INK), rgb('#ff8f76')],
  ['popup alt button', rgb(INK), rgb('#fff4e8')],
  ['hint bar over the lightest wall', rgb('#fff4e8'), over(PILL, 0.87, '#ffe6d6')],
  ['disabled shop button', rgb(INK), rgb('#d9cfc8')],
  ['payout pill, good', rgb('#ffffff'), rgb('#236656')],
  ['payout pill, short pay', rgb('#ffffff'), rgb('#8a2a3a')],
  ['good float on white', rgb('#267a52'), rgb('#ffffff')],
  ['bad float on white', rgb('#b83549'), rgb('#ffffff')],
  ['review stars on white', rgb('#a35516'), rgb('#ffffff')],
  ['caption on kitchen wall', rgb(INK), rgb('#ffd0bd')],
  ['caption on counter wood', rgb(INK), rgb('#cf9466')],
  ['caption on counter edge', rgb(INK), rgb('#e8b688')],
];

describe('contrast', () => {
  test.each(PAIRS)('%s is at least 4.5:1', (_, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  test('float text is outlined and the coach bubble hides the picked-tool bar', () => {
    const hints = readFileSync('src/ui/hints.css', 'utf8');
    expect(hints).toMatch(/\.float \{[^}]*-webkit-text-stroke: 3px #fff/);
    expect(hints).toMatch(/#coach:not\(\[hidden\]\)\) #hint \{ visibility: hidden/);
  });

  test('the colours checked here are the ones the CSS uses', () => {
    for (const hex of [PILL, '#fff4e8', '#fff3df', '#236656', '#fffdf3', '#ff8f76', '#d9cfc8', '#267a52', '#b83549', '#a35516']) expect(css.toLowerCase()).toContain(hex);
    const motion = readFileSync('src/art/motion.css', 'utf8').toLowerCase();
    for (const hex of ['#236656', '#8a2a3a', '#ffffff']) expect(motion).toContain(hex);
    expect(tokens.toLowerCase()).toContain(INK);
    expect(tokens.toLowerCase()).toContain(CREAM);
  });
});
