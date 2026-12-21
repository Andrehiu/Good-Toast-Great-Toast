// Feature `upgradesVisible` (task 051).
import type { Feature } from '../registry';
import { art, kitchenRoom } from '../../ui/stage';
import { stationArt, applyWideKnife } from '../../art/upgrades';
import { draw, newlyOwned, type UpgradeSlot } from './logic';

type Listener = (id: UpgradeSlot) => void;
const listeners: Listener[] = [];
/** Later art and sound subscribe here; fires once per purchase, never again after a reload. */
export const onUpgradeBought = (cb: Listener): void => {
  listeners.push(cb);
};

export const feature: Feature = {
  id: 'upgradesVisible',
  init(ctx) {
    const layer = ctx.mount('cafe-front');
    const box = document.createElement('div');
    box.className = 'upgrade-stations';
    layer.appendChild(box);
    // First run with the flag on: what is already owned counts as announced, so nothing replays.
    if (ctx.extras<{ announced: string[] } | undefined>('upgradesVisible') === undefined) {
      ctx.setExtras('upgradesVisible', { announced: ctx.getProgress().owned.slice() });
    }
    const sync = (): void => {
      const p = ctx.getProgress();
      draw<Node>(box, p, slot => {
        if (slot !== 'knife') return stationArt(slot);
        // Keep the existing Pixi sprite's lift and selection ring.
        applyWideKnife(kitchenRoom, art.tex('knife'));
        return document.createDocumentFragment();
      });
      const announced = ctx.extras<{ announced: string[] }>('upgradesVisible').announced;
      const fresh = newlyOwned(p, announced);
      if (fresh.length === 0) return;
      ctx.setExtras('upgradesVisible', { announced: [...announced, ...fresh] });
      for (const id of fresh) for (const cb of listeners) cb(id);
    };
    sync();
    ctx.on('dayStart', sync);
    ctx.on('dayEnd', sync);
  },
};
