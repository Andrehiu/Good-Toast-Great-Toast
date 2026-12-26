import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { newDay } from '../../src/game/day';
import { newProgress } from '../../src/game/shop';
import { renderHint } from '../../src/ui/render';
import { ui } from '../../src/ui/state';

const bar = vi.hoisted(() => ({ style: { display: '' }, textContent: '' }));
vi.mock('../../src/ui/state', async (original) => ({ ...(await original<typeof import('../../src/ui/state')>()), $: () => bar }));

test('the hint bar names the gesture each ingredient needs', () => {
  ui.day = newDay(newProgress(), { seed: 1 });
  const words = (tool: typeof ui.tool): string => {
    ui.tool = tool;
    renderHint();
    return bar.textContent;
  };
  expect(words({ kind: 'spread', name: 'jam' })).toMatch(/^Rub the toast to spread jam/);
  expect(words({ kind: 'spread', name: 'avocado' })).toMatch(/^Tap the toast five times to smash avocado/);
  expect(words({ kind: 'top', name: 'cheese' })).toMatch(/^Rub up and down on the toast to grate cheese/);
  ui.day = null;
  ui.tool = null;
});

test('the how-to card does not tell players to tap toppings on', () => {
  const card = /\['Top', 'tub-jam', '([^']+)'\]/.exec(readFileSync('src/ui/screens.ts', 'utf8'))![1]!;
  expect(card).not.toMatch(/tap/i);
  expect(card).toMatch(/drag eggs/);
  expect(card).toMatch(/cheese up and down/);
});

test('with the avocado in hand the bubble still says tap, not rub', () => {
  // The bubble is placed on a live page, so check its words in the source.
  const bubble = readFileSync('src/ui/hints.ts', 'utf8');
  expect(bubble).toMatch(/next\.id === 'smash' \? 'Tap the \*toast\* to smash avocado'/);
});
