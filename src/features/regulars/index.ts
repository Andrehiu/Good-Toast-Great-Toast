// Regulars' book (task 057 logic). Flag `regularsBook`. Art is PLACEHOLDER until Codex draws it. Rewards are cosmetic keys only.
import { ui } from '../../ui/state';
import type { Customer } from '../../game/types';
import type { Feature, FeatureCtx } from '../registry';
import { placeholder } from '../placeholder';
import { onNewCustomer } from '../../game/day';
import { menuFor } from '../../game/ramp';
import { applyFavourite } from './favourite';
import { CAST, MAX_HEARTS, giftsIn, heartsOf, repairBook, settleCustomer, type Book } from './book';

let book: Book = repairBook(undefined);

/** Hearts earned by this animal, 0 to 3. */
export const heartsFor = (id: string): number => heartsOf(book, id);
/** Gift keys earned so far (`gift:<id>`), for the café looks feature to consume. */
export const giftsOwned = (): string[] => giftsIn(book);

function openBook(ctx: FeatureCtx): void {
  const modal = ctx.mount('modal');
  const sheet = document.createElement('div');
  sheet.style.cssText = 'position:absolute;inset:8px;overflow:auto;background:#fffaf2;border:2px solid #875537;padding:8px;pointer-events:auto;font:14px sans-serif;color:#5b3a2c';
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.style.cssText = 'min-width:44px;min-height:44px';
  close.onclick = () => sheet.remove();
  sheet.append(placeholder("Regulars' book (placeholder)"), close);
  for (const id of CAST) {
    const p = book[id]!;
    const row = document.createElement('div');
    row.textContent = p.seen ? `${id}  ${'♥'.repeat(p.hearts)}${'♡'.repeat(MAX_HEARTS - p.hearts)}  likes ${p.favouriteOrder}` : '? ? ?  (not met yet)';
    sheet.appendChild(row);
  }
  modal.appendChild(sheet);
}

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
      settleCustomer(book, c);
      ctx.setExtras('regularsBook', book);
    };
    // A finished order flips the customer to "leaving" in the same frame the served event is read.
    ctx.on('customerServed', () => ui.day?.customers.forEach(settle));
    ctx.on('customerLeft', (c) => c && settle(c as Customer));

    const button = document.createElement('button');
    button.textContent = 'Book';
    button.style.cssText = 'position:absolute;right:8px;bottom:8px;min-width:44px;min-height:44px;pointer-events:auto';
    button.onclick = () => openBook(ctx);
    ctx.mount('hud').appendChild(button);
  },
};
