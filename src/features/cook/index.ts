import { ui } from '../../ui/state';
import type { Feature } from '../registry';
import { placeholder } from '../placeholder';
import { COOK_HIRE_COST } from './numbers';
import { cookTick, hire, newCookRun, newCookState, payWage, type CookRun, type CookState } from './logic';

export const feature: Feature = {
  id: 'helperCook',
  init(ctx) {
    const state = (): CookState => ctx.extras<CookState | undefined>('helperCook') ?? newCookState();
    let run: CookRun | null = null;
    let runDay: object | null = null;

    // PLACEHOLDER art and control: a dashed box. Codex draws the real cook (A-053-art).
    const box = ctx.mount('hud').appendChild(placeholder(''));
    box.style.cssText += ';position:absolute;left:8px;bottom:8px;pointer-events:auto';
    const paint = () => {
      box.textContent = state().hired ? 'Cook: toast (art todo)' : `Hire cook $${COOK_HIRE_COST} (art todo)`;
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
