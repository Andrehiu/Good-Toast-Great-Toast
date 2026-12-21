// Toast atlas (task 058 logic). Flag `atlas`. Art is PLACEHOLDER until Codex draws it.
import { ui } from '../../ui/state';
import type { Customer } from '../../game/types';
import type { Feature } from '../registry';
import { placeholder } from '../placeholder';
import { ALL_KEYS, discover, keyOf, repairAtlas } from './book';

let list: string[] = [];

/** Keys found so far. */
export const discovered = (): string[] => [...list];
/** How many plates exist to find. */
export const total = (): number => ALL_KEYS.length;
/** True when this plate has not been served yet. */
export const isNew = (key: string): boolean => !list.includes(key);

export const feature: Feature = {
  id: 'atlas',
  init(ctx) {
    list = repairAtlas(ctx.extras<unknown>('atlas'));
    const counted = new WeakSet<object>();
    const settle = (c: Customer): void => {
      if (counted.has(c)) return;
      if (c.state !== 'leaving' && !c.items.every((it) => it.done)) return;
      counted.add(c);
      let found = false;
      for (const it of c.items) if (it.done && discover(list, keyOf(it))) found = true;
      if (!found) return;
      ctx.setExtras('atlas', list);
      const badge = placeholder('New!');
      badge.style.cssText += ';position:absolute;left:8px;top:8px';
      ctx.mount('hud').appendChild(badge);
      setTimeout(() => badge.remove(), 1500);
    };
    // Same pattern as the regulars' book: a served order flips the customer to "leaving" in the frame the event is read.
    ctx.on('customerServed', () => ui.day?.customers.forEach(settle));
    ctx.on('customerLeft', (c) => c && settle(c as Customer));
  },
};
