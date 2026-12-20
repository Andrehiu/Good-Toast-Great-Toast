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
  expect(knifeSwipe(2, 80, 3.9)).toBe('rect');
  expect(knifeSwipe(70, 60, 3.9)).toBe('tri');
  expect(knifeSwipe(10, 8, 3.9)).toBe('short');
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
