import { expect, test, vi } from 'vitest';
import * as dayRules from '../../src/game/day';
import { simulate } from '../../src/game/sim';
import { renderHud } from '../../src/ui/render';
import { ui } from '../../src/ui/state';

vi.mock('../../src/ui/state', async (importOriginal) => {
  const state = await importOriginal<typeof import('../../src/ui/state')>();
  const hud = new Map(['clock', 'happy', 'coins', 'earnings', 'ingredient-cost', 'stars', 'ticket'].map(id => [id, {
    firstElementChild: id === 'coins' ? {} : null,
    classList: { toggle: vi.fn() },
    textContent: '',
  }]));
  return { ...state, $: (id: string) => hud.get(id) };
});

test('rendering the HUD leaves bot-day profit and bank byte-for-byte unchanged', () => {
  const tickDay = dayRules.tickDay;
  const previousUi = { day: ui.day, progress: ui.progress };

  function replay(withHud: boolean): string {
    const totals: { profit: number; bank: number }[] = [];
    const tick = vi.spyOn(dayRules, 'tickDay').mockImplementation((day, progress, dt) => {
      const alreadyClosed = day.over;
      tickDay(day, progress, dt);
      if (withHud) {
        ui.day = day;
        ui.progress = progress;
        renderHud();
      }
      if (!alreadyClosed && day.result) totals.push({ profit: day.result.profit, bank: progress.bank });
    });
    try {
      simulate(17);
      expect(totals).toHaveLength(10);
      return JSON.stringify(totals);
    } finally {
      tick.mockRestore();
      Object.assign(ui, previousUi);
    }
  }

  const baseline = replay(false);
  expect(replay(true)).toBe(baseline);
  console.log('Identical bot-day profit and bank', baseline);
});
