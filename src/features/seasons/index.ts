// Seasons (052): a banner, a decor key and a visitor chip per season. Logic only; art is placeholder.
import type { Feature } from '../registry';
import { placeholder } from '../placeholder';
import { onNewCustomer } from '../../game/day';
import { offerVisitor, seasonForDay } from './seasons';

export { currentSeason, seasonForDay } from './seasons';

export const feature: Feature = {
  id: 'seasons',
  init(ctx) {
    onNewCustomer((c, day, _p, index) => void offerVisitor(c, day.number, index));
    ctx.on('dayStart', () => {
      const s = seasonForDay(ctx.getProgress().day);
      const layer = ctx.mount('cafe-back');
      layer.querySelector('[data-seasons]')?.remove();
      const box = document.createElement('div');
      box.dataset.seasons = s.id;
      box.dataset.decor = s.decorKey;
      box.dataset.tint = s.ticketTint;
      box.style.cssText = 'position:absolute;top:6px;left:6px;display:flex;gap:6px';
      box.append(placeholder(`Season: ${s.name} (decor: ${s.decorKey})`));
      // Visitor: shown once per day, never touches payout.
      if (s.visitorId) box.append(placeholder(`Visitor: ${s.visitorId}`));
      layer.append(box);
    });
  },
};
