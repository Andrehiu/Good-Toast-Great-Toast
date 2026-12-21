import { ui } from '../../ui/state';
import type { Feature } from '../registry';
import '../../art/cook/cook.css';
import { COOK_HIRE_COST } from './numbers';
import { cookTick, hire, newCookRun, newCookState, payWage, type CookRun, type CookState } from './logic';

export const feature: Feature = {
  id: 'helperCook',
  init(ctx) {
    const state = (): CookState => ctx.extras<CookState | undefined>('helperCook') ?? newCookState();
    let run: CookRun | null = null;
    let runDay: object | null = null;

    const box = ctx.mount('hud').appendChild(document.createElement('button'));
    box.type = 'button';
    box.className = 'cook-station';
    const label = box.appendChild(document.createElement('span'));
    const paint = () => {
      box.disabled = !!state().hired;
      label.textContent = box.disabled ? 'Toast cook' : `Hire cook $${COOK_HIRE_COST}`;
    };
    box.addEventListener('click', () => {
      const s = state();
      let ok = false;
      ctx.update((p) => { ok = hire(p, s); });
      if (ok) ctx.setExtras('helperCook', s);
      paint();
    });
    paint();

    ctx.on('tick', (dt) => {
      const day = ui.day;
      if (!day || day.over) return;
      if (runDay !== day) { runDay = day; run = newCookRun(day); }
      cookTick(state(), run!, day, dt as number);
    });
    ctx.on('dayEnd', () => {
      const day = ui.day;
      if (!day) return;
      const s = state();
      ctx.update((p) => { payWage(p, s, day.number); });
      ctx.setExtras('helperCook', s);
      paint();
    });
  },
};
