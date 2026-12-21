import { describe, expect, it } from 'vitest';
import type { Customer } from '../../game/types';
import { isOn } from '../flags';
import { askLine } from './index';
import { ASK_CHANCE, CAT_LINES } from './numbers';

const cust = (regular: Customer['regular']) => ({ regular, animal: regular ?? 'bunny' }) as Customer;

describe('Waffle', () => {
  it('is shipped on (owner ship 2026-12-21)', () => expect(isOn('cat')).toBe(true));
  it('only regulars ask, and only on a low roll', () => {
    expect(askLine(cust(null), 0)).toBeNull();
    expect(askLine(cust('fox'), ASK_CHANCE + 0.01)).toBeNull();
    expect(askLine(cust('owl'), 0)).toBe(CAT_LINES.owl);
  });
  it('has a line for every regular', () => {
    for (const id of ['fox', 'owl', 'panda'] as const) expect(CAT_LINES[id].length).toBeGreaterThan(0);
  });
});
