// Waffle the shelf cat (flag "cat"). Logic only; the box below is placeholder art until Codex draws her.
// Never blocks a station: only her own box takes pointer events. Never touches money or timers.
import type { Customer } from '../../game/types';
import type { Feature } from '../registry';
import { placeholder } from '../placeholder';
import { newCat, tap, tick, type Phase } from './machine';
import { ASK_CHANCE, CAT_LINES, HEARTS, LINE_SECONDS, NAME } from './numbers';

interface Saved { taps: number }

/** Line a leaving regular says about Waffle, or null. `roll` is a 0..1 random number. */
export function askLine(c: Customer, roll: number): string | null {
  return c.regular && roll < ASK_CHANCE ? CAT_LINES[c.regular] : null;
}

const LABEL: Record<Phase, string> = { nap: 'zzz', ears: '!', purr: '♥ purr' };

export const feature: Feature = {
  id: 'cat',
  init(ctx) {
    const cat = newCat(ctx.extras<Saved | undefined>('cat')?.taps ?? 0);
    const root = ctx.mount('cafe-back');
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;right:12px;top:8px;text-align:center';
    const art = placeholder(`${NAME} (cat art TBD)`);
    art.style.pointerEvents = 'auto';
    art.style.cursor = 'pointer';
    const tag = document.createElement('div');
    tag.textContent = NAME;
    tag.style.cssText = 'font:700 11px sans-serif;color:#5b3a2c';
    const bubble = document.createElement('div');
    bubble.style.cssText = 'font:600 11px sans-serif;color:#5b3a2c;background:#fffaf2;border-radius:8px;padding:2px 6px;max-width:150px;display:none';
    box.append(bubble, art, tag);
    root.appendChild(box);

    let line = 0;
    const render = () => {
      art.dataset.phase = cat.phase;
      art.textContent = `${NAME} ${LABEL[cat.phase]}`;
    };
    const hearts = () => {
      for (let i = 0; i < HEARTS; i++) {
        const h = document.createElement('div');
        h.textContent = '♥';
        h.style.cssText = `position:absolute;left:${20 + i * 25}%;top:-6px;color:#d9534f;font:700 14px sans-serif;transition:transform 1s,opacity 1s`;
        box.appendChild(h);
        requestAnimationFrame(() => { h.style.transform = 'translateY(-24px)'; h.style.opacity = '0'; });
        setTimeout(() => h.remove(), 1100);
      }
    };
    art.addEventListener('pointerdown', () => {
      if (tap(cat)) hearts();
      ctx.setExtras('cat', { taps: cat.taps } satisfies Saved);
      render();
    });
    ctx.on('tick', (dt) => {
      const before = cat.phase;
      tick(cat, dt as number);
      if (cat.phase !== before) render();
      if (line > 0 && (line -= dt as number) <= 0) bubble.style.display = 'none';
    });
    ctx.on('customerLeft', (c) => {
      const text = askLine(c as Customer, Math.random());
      if (!text) return;
      bubble.textContent = text;
      bubble.style.display = 'block';
      line = LINE_SECONDS;
    });
    render();
  },
};
