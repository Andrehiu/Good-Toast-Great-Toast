import { expect, test } from 'vitest';
import { newDay, tickDay } from './day';
import { nextHint, type Tip } from './hints';
import { newProgress } from './shop';
import * as kitchen from './kitchen';
import { AVOCADO_TAPS, COVER_CELLS, newPlate } from './plate';

function fixture() {
  const progress = newProgress();
  const day = newDay(progress, { seed: 88 });
  tickDay(day, progress, 1.1);
  day.customer!.items = [{ recipe: 'cheesy', level: 3, cut: 'tri', done: false }];
  return day;
}

test('hints follow the order through a full plate and never skip ahead', () => {
  const d = fixture();
  const seen = new Set<Tip>();
  function check(id: Tip, kitchenView = true) {
    const hint = nextHint(d, kitchenView, seen);
    expect(hint?.id).toBe(id);
    expect(hint!.text.split(' ').length).toBeLessThanOrEqual(8);
    seen.add(id);
    expect(nextHint(d, kitchenView, seen)).toBeNull();
  }
  check('order', false);
  kitchen.reply(d, 'ok');
  check('bread');
  kitchen.breadToToaster(d, 1);
  check('dial');
  kitchen.turnDial(d, 1);
  check('lever');
  kitchen.pullLeverDown(d, 1);
  check('prep');
  expect(nextHint(d, true, seen)).toBeNull();
  kitchen.pushLeverUp(d, 1);
  check('plate');
  kitchen.toastToPlate(d, 1, 2);
  check('spread');
  kitchen.beginSpread(d, 2, 'butter')!.cells = COVER_CELLS.map((_, i) => i);
  check('topping');
  kitchen.topping(d, 2, 'cheese');
  check('knife');
  kitchen.cut(d, 2, 60, 60);
  check('send');
  kitchen.sendUp(d, 2);
  check('serve', false);
});

test('burnt food prompts disposal and a correctly set dial is left alone', () => {
  const d = fixture();
  kitchen.reply(d, 'ok');
  kitchen.breadToToaster(d, 0);
  kitchen.turnDial(d, 0);
  expect(nextHint(d, true, new Set())?.id).toBe('lever');
  d.toasters[0]!.bread = 97;
  expect(nextHint(d, true, new Set())?.id).toBe('bin');
});

test('cheese and avocado hints name the gesture that works', () => {
  const d = fixture();
  kitchen.reply(d, 'ok');
  d.slots[0] = newPlate(63);
  kitchen.beginSpread(d, 0, 'butter')!.cells = COVER_CELLS.map((_, i) => i);
  // Cheese is grated up and down; a tap does nothing.
  expect(kitchen.grate(d, 0, 0, 0)).toBeNull();
  expect(nextHint(d, true, new Set())).toMatchObject({ id: 'topping', text: 'Tap *cheese*, then rub up and down' });

  d.customer!.items = [{ recipe: 'avoegg', level: 3, cut: 'tri', done: false }];
  // Shown even to someone who already learned to rub butter on.
  const hint = nextHint(d, true, new Set<Tip>(['spread']))!;
  expect(hint).toMatchObject({ id: 'smash', target: 'tub:avocado', text: `Tap *avocado*, then tap the toast ${AVOCADO_TAPS} times` });
  // It stays until the last tap, because four taps still cost part of the tip.
  for (let i = 1; i < AVOCADO_TAPS; i++) kitchen.smash(d, 0);
  expect(nextHint(d, true, new Set())?.id).toBe('smash');
  kitchen.smash(d, 0);
  expect(nextHint(d, true, new Set())?.id).toBe('egg');
  expect(hint.text.split(' ').length).toBeLessThanOrEqual(8);
});
