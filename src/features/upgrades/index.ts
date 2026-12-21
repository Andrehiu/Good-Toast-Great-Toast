// Feature `upgradesVisible` (task 051). PLACEHOLDER ART: dashed labelled boxes until task A-051-art.
import type { Feature } from '../registry';
import { placeholder } from '../placeholder';
import { draw, newlyOwned, type UpgradeSlot } from './logic';

type Listener = (id: UpgradeSlot) => void;
const listeners: Listener[] = [];
/** Later art and sound subscribe here; fires once per purchase, never again after a reload. */
export const onUpgradeBought = (cb: Listener): void => {
  listeners.push(cb);
};

// Placeholder spots, percent of the screen. Real positions come with the art task.
const SPOT: Record<UpgradeSlot, { label: string; left: number; top: number }> = {
  knife: { label: 'wide knife', left: 4, top: 60 },
  chairs: { label: 'comfy chairs', left: 4, top: 30 },
  hours: { label: 'longer-hours sign', left: 40, top: 2 },
  pan2: { label: 'second pan', left: 70, top: 60 },
};

export const feature: Feature = {
  id: 'upgradesVisible',
  init(ctx) {
    const layer = ctx.mount('cafe-front');
    const box = document.createElement('div');
    layer.appendChild(box);
    // First run with the flag on: what is already owned counts as announced, so nothing replays.
    if (ctx.extras<{ announced: string[] } | undefined>('upgradesVisible') === undefined) {
      ctx.setExtras('upgradesVisible', { announced: ctx.getProgress().owned.slice() });
    }
    const sync = (): void => {
      const p = ctx.getProgress();
      draw(box, p, (slot) => {
        const el = placeholder(SPOT[slot].label);
        el.style.position = 'absolute';
        el.style.left = `${SPOT[slot].left}%`;
        el.style.top = `${SPOT[slot].top}%`;
        return el;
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
