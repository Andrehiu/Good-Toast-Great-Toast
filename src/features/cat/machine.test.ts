import { describe, expect, it } from 'vitest';
import { newCat, tap, tick } from './machine';
import { EARS_WINDOW, PURR_SECONDS } from './numbers';

describe('Waffle state machine', () => {
  it('naps until tapped, then ears go up', () => {
    const c = newCat();
    tick(c, 100);
    expect(c.phase).toBe('nap');
    expect(tap(c)).toBe(false);
    expect(c.phase).toBe('ears');
  });
  it('purrs on a second tap inside the window', () => {
    const c = newCat();
    tap(c);
    tick(c, EARS_WINDOW - 0.1);
    expect(tap(c)).toBe(true);
    expect(c.phase).toBe('purr');
  });
  it('falls back to nap when the second tap is late', () => {
    const c = newCat();
    tap(c);
    tick(c, EARS_WINDOW + 0.1);
    expect(c.phase).toBe('nap');
  });
  it('purr ends after its seconds, taps during purr only count', () => {
    const c = newCat();
    tap(c);
    tap(c);
    expect(tap(c)).toBe(false);
    expect(c.phase).toBe('purr');
    tick(c, PURR_SECONDS + 0.1);
    expect(c.phase).toBe('nap');
  });
  it('counts every tap and resumes from a saved count', () => {
    const c = newCat(5);
    tap(c); tap(c); tap(c);
    expect(c.taps).toBe(8);
  });
});
