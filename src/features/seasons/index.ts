// Seasons (052): the seasonal ticket, hatch decorations and visiting customer.
import type { Feature } from '../registry';
import { drawSeason, showVisitor } from '../../art/seasons';
import { onNewCustomer } from '../../game/day';
import { offerVisitor, seasonForDay } from './seasons';

export { currentSeason, seasonForDay } from './seasons';

export const feature: Feature = {
  id: 'seasons',
  init(ctx) {
    let guest: object | undefined;
    onNewCustomer((c, day, _p, index) => {
      offerVisitor(c, day.number, index);
      // The first customer always enters the left seat.
      if (index === 0) {
        guest = c;
        showVisitor(c.visitor);
      }
    });
    ctx.on('customerLeft', customer => {
      if (customer === guest) showVisitor();
    });
    ctx.on('dayStart', () => drawSeason(seasonForDay(ctx.getProgress().day)));
  },
};
