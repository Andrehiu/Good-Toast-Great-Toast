import { expect, test } from 'vitest';
import { serveRefusal, serveText } from './serveText';

test('only the last toast of an order shows money', () => {
  expect(serveText('Perfect!', 0, 1)).toBe('Perfect! · 1 more to go');
  expect(serveText('Perfect!', 14.5, 0)).toBe('Perfect! +$14.50');
});

test('a refused plate says what to do about it', () => {
  expect(serveRefusal('talking')).toBe('Accept the order first');
  expect(serveRefusal('leaving')).toBe('This customer is leaving');
});
