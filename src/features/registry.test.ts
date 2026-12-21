import { describe, expect, it, vi } from 'vitest';
import { initFeatures, type Feature } from './registry';

describe('registry', () => {
  it('does not init a feature whose flag is off', () => {
    const init = vi.fn();
    const feature: Feature = { id: 'cat', init };
    initFeatures({ './cat/index.ts': { feature }, './x/index.ts': {} });
    expect(init).not.toHaveBeenCalled();
  });
});
