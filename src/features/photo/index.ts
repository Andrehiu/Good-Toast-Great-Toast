// Task 054: photo moment. Offer a keepsake photo after a great day or a new regular. Flag: `photo`.
import type { Feature } from '../registry';
import { ui } from '../../ui/state';
import { savePhoto } from './capture';
import { showPhotoModal } from './modal';
import { shouldOffer } from './rule';

let lastOfferedDay: number | null = null;

export const feature: Feature = {
  id: 'photo',
  init(ctx) {
    ctx.on('dayEnd', () => {
      const day = ui.day;
      if (!day) return;
      const summary = { stars: day.reviews.map((r) => r.stars), newRegular: day.newRegular !== null };
      if (!shouldOffer(summary, day.number, lastOfferedDay)) return;
      lastOfferedDay = day.number;
      showPhotoModal(ctx.mount('modal'), () => savePhoto());
    });
  },
};
