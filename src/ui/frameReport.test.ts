import { expect, test } from 'vitest';
import { newDay } from '../game/day';
import { newProgress } from '../game/shop';
import { FrameReport } from './frameReport';

test('report keeps real spikes, excludes pauses and resets on a new day', () => {
  const p = newProgress();
  const day = newDay(p, { seed: 1 });
  const report = new FrameReport();
  for (let n = 1; n <= 21; n++) report.sample(day, false, 16 * n);
  report.sample(day, false, 636);
  report.sample(day, true, 650);
  day.ledger.plates++;
  report.sample(day, false, 6000);
  report.sample(day, false, 6400);
  expect(report.summary()).toContain('22 gaps · p95 300.0 ms · worst 400.0 ms · before first serve 300.0 ms');
  report.sample(newDay(p, { seed: 2 }), false, 7000);
  expect(report.summary()).toBe('No frame samples');
});
