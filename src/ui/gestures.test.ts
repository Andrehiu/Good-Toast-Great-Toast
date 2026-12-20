import { expect, test } from 'vitest';
import { distanceToBox, roomSwipe, accepts, inBin, isSendUp, knifeSwipe, leverSwipe, toUnit, ZONES } from './gestures';

test('a drag of the wrong kind is refused by a zone', () => {
  expect(accepts(ZONES.toaster.join(' '), 'bread')).toBe(true);
  expect(accepts(ZONES.toaster.join(' '), 'egg')).toBe(false);
  expect(accepts(ZONES.pan.join(' '), 'egg')).toBe(true);
  expect(accepts(ZONES.pan.join(' '), 'bread')).toBe(false);
  expect(accepts(ZONES.slot.join(' '), 'panegg')).toBe(true);
  expect(accepts(ZONES.slot.join(' '), 'landed')).toBe(false);
});

test('the bin is the bottom 10%, and never takes bread, eggs or served plates', () => {
  expect(inBin(360, 390, 'plate')).toBe(true);
  expect(inBin(340, 390, 'plate')).toBe(false);
  expect(inBin(380, 390, 'bread')).toBe(false);
  expect(inBin(380, 390, 'landed')).toBe(false);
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
