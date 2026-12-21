// Regulars' book (task 057 logic). Flag `regularsBook`. Rewards are cosmetic keys only.
import { ui } from '../../ui/state';
import type { Customer } from '../../game/types';
import type { Feature } from '../registry';
import { openBook, showHeart } from '../../art/regulars/book';
import { hatchCustomer } from '../../ui/hatch';
import { onNewCustomer } from '../../game/day';
import { menuFor } from '../../game/ramp';
import { applyFavourite } from './favourite';
import { giftsIn, heartsOf, repairBook, settleCustomer, type Book } from './book';

let book: Book = repairBook(undefined);

/** Hearts earned by this animal, 0 to 3. */
export const heartsFor = (id: string): number => heartsOf(book, id);
/** Gift keys earned so far (`gift:<id>`), for the café looks feature to consume. */
export const giftsOwned = (): string[] => giftsIn(book);

export const feature: Feature = {
  id: 'regularsBook',
  init(ctx) {
    book = repairBook(ctx.extras<unknown>('regularsBook'));
    onNewCustomer((c, day, progress) => void applyFavourite(c, book, menuFor(progress, day.plan), day, day.plan));
    const done = new WeakSet<object>();
    const settle = (c: Customer): void => {
      if (done.has(c)) return;
      if (c.state !== 'leaving' && !c.items.every((it) => it.done)) return;
      done.add(c);
      if (settleCustomer(book, c)) {
        showHeart(ctx.mount('hud'), c.animal, hatchCustomer(1) === c ? 1 : 0);
      }
      ctx.setExtras('regularsBook', book);
    };
    // A finished order flips the customer to "leaving" in the same frame the served event is read.
    ctx.on('customerServed', () => ui.day?.customers.forEach(settle));
    ctx.on('customerLeft', (c) => c && settle(c as Customer));

    const button = document.createElement('button');
    button.className = 'friends-tab';
    button.setAttribute('aria-label', 'Regulars’ Book');
    button.onclick = () => openBook(ctx.mount('modal'), book);
    document.getElementById('clock')!.after(button);
  },
};
