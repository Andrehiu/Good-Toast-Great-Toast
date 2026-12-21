import { expect, test } from 'vitest';
import { isTap, pickTap, distanceToBox, roomSwipe, accepts, binnable, isSendUp, knifeStroke, knifeSwipe, leverSwipe, toUnit, ZONES } from './gestures';

test('a drag of the wrong kind is refused by a zone', () => {
  expect(accepts(ZONES.toaster.join(' '), 'bread')).toBe(true);
  expect(accepts(ZONES.toaster.join(' '), 'egg')).toBe(false);
  expect(accepts(ZONES.pan.join(' '), 'egg')).toBe(true);
  expect(accepts(ZONES.pan.join(' '), 'bread')).toBe(false);
  expect(accepts(ZONES.slot.join(' '), 'panegg')).toBe(true);
  expect(accepts(ZONES.slot.join(' '), 'landed')).toBe(false);
});

test('only kitchen food can go in the trash can', () => {
  for (const kind of ['plate', 'toast', 'bread', 'panegg'] as const) expect(binnable(kind)).toBe(true);
  expect(binnable('egg')).toBe(false);
  expect(binnable('landed')).toBe(false);
});

test('traces map to actions: lever, send up, knife', () => {
  expect(leverSwipe(45)).toBe('down');
  expect(leverSwipe(-30)).toBe('up');
  expect(leverSwipe(12)).toBeNull();
  expect(isSendUp(300, 200, 390)).toBe(true);
  expect(isSendUp(300, 250, 390)).toBe(false);
  expect(knifeSwipe(2, 80, 100)).toBe('rect');
  expect(knifeSwipe(70, 60, 100)).toBe('tri');
  expect(knifeSwipe(10, 8, 100)).toBe('short');
});

test('touch points clamp to the slice', () => {
  const box = { left: 100, top: 100, width: 100, height: 100 };
  expect(toUnit([150, 125], box)).toEqual([0.5, 0.25]);
  expect(toUnit([20, 400], box)).toEqual([0, 1]);
});

test('thumb tolerance measures the nearest edge, including corners', () => {
  const box = { x: 5, y: 10, width: 50, height: 80 };
  expect(distanceToBox(5, 45, box)).toBe(0);
  expect(distanceToBox(64, 45, box)).toBe(9);
  expect(distanceToBox(58, 94, box)).toBe(5);
});

test('room swipes require intentional horizontal motion', () => {
  expect(roomSwipe(-120, 30, 844)).toBe(true);
  expect(roomSwipe(120, 110, 844)).toBe(false);
  expect(roomSwipe(19, 1, 667)).toBe(false);
});

test('knife requires 55% of the crossed axis in either direction', () => {
  expect(knifeSwipe(54, 0, 100)).toBe('short');
  expect(knifeSwipe(-55, 0, 100)).toBe('rect');
  expect(knifeSwipe(0, 43, 100, 80)).toBe('short');
  expect(knifeSwipe(0, -44, 100, 80)).toBe('rect');
  expect(knifeSwipe(49, 49, 100)).toBe('short');
  expect(knifeSwipe(50, -50, 100)).toBe('tri');
});

test('knife allows 25 degrees either side of straight', () => {
  for (const degrees of [24, 25, 26, 64, 65, 66]) {
    const a = degrees * Math.PI / 180;
    expect(knifeSwipe(-90 * Math.cos(a), 90 * Math.sin(a), 100))
      .toBe(degrees > 25 && degrees < 65 ? 'tri' : 'rect');
  }
});

test('a knife swipe can start on the plate outside the toast and cross the slice', () => {
  const box = { x: 100, y: 100, width: 82, height: 64 };
  expect(knifeStroke([97, 132], [200, 132], box)).toEqual([[97, 132], [196, 132]]);
  expect(knifeStroke([65, 132], [200, 132], box)).toEqual([[86, 132], [196, 132]]);
  expect(knifeStroke([65, 132], [60, 132], box)).toBeNull();
  expect(knifeStroke([65, 80], [200, 80], box)).toBeNull();
});

test('tap halo: 8 px outside a target registers, a neighbour keeps its own tap', () => {
  const dial = { x: 100, y: 100, width: 40, height: 40 };
  const lever = { x: 150, y: 100, width: 20, height: 40 };
  const dials = [['dial0', dial]] as const;
  expect(pickTap(dials, [lever], 92, 120, 8)).toBe('dial0');
  expect(pickTap(dials, [lever], 91, 120, 8)).toBeNull();
  expect(pickTap(dials, [lever], 148, 120, 8)).toBe('dial0');
  expect(pickTap(dials, [lever], 152, 120, 8)).toBeNull();
  expect(pickTap(dials, [], 120, 120, 0)).toBe('dial0');
  const two = [['tub:a', dial], ['tub:b', { x: 150, y: 100, width: 40, height: 40 }]] as const;
  expect(pickTap(two, [], 147, 120, 8)).toBe('tub:b');
  expect(pickTap(two, [], 143, 120, 8)).toBe('tub:a');
});

test('a tap is under 8 px and 250 ms; otherwise it is a drag', () => {
  expect(isTap(0, 80)).toBe(true);
  expect(isTap(8, 249)).toBe(true);
  expect(isTap(9, 80)).toBe(false);
  expect(isTap(2, 250)).toBe(false);
  expect(isTap(40, 600)).toBe(false);
});
