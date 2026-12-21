// Feature `looks` (task 059 logic). PLACEHOLDER ART: plain buttons until the art task draws the real looks. Flag off = nothing runs.
import type { Feature } from '../registry';
import { placeholder } from '../placeholder';
import { giftsOwned } from '../regulars';
import { choose, howToGet, isUnlocked, repairLooks, unlockKeys, type Chosen } from './logic';
import { SLOTS } from './numbers';

let chosen: Chosen = repairLooks(undefined);
/** Current look per slot, for the art task to read. */
export const lookOf = (slot: string): string => chosen[slot] ?? '';

export const feature: Feature = {
  id: 'looks',
  init(ctx) {
    chosen = repairLooks(ctx.extras<unknown>('looks'));
    const open = (): void => {
      const sheet = document.createElement('div');
      sheet.style.cssText = 'position:absolute;inset:8px;overflow:auto;background:#fffaf2;border:2px solid #875537;padding:8px;pointer-events:auto;font:14px sans-serif;color:#5b3a2c';
      const render = (): void => {
        sheet.replaceChildren(placeholder('Café looks (placeholder)'));
        const close = document.createElement('button');
        close.textContent = 'Close';
        close.style.cssText = 'min-width:44px;min-height:44px';
        close.onclick = () => sheet.remove();
        sheet.appendChild(close);
        const keys = unlockKeys(giftsOwned(), ctx.getProgress().owned);
        for (const s of SLOTS) {
          const row = document.createElement('div');
          row.append(`${s.name}: `);
          for (const c of s.choices) {
            const b = document.createElement('button');
            const ok = isUnlocked(c, keys);
            b.textContent = ok ? `${c.id === chosen[s.id] ? '● ' : ''}${c.name}` : `${c.name} (${howToGet(c)})`;
            b.style.cssText = `min-width:44px;min-height:44px;${ok ? '' : 'opacity:.4'}`;
            b.onclick = () => {
              const next = choose(chosen, s.id, c.id, keys);
              if (!next) return;
              chosen = next;
              ctx.setExtras('looks', chosen);
              render();
            };
            row.appendChild(b);
          }
          sheet.appendChild(row);
        }
      };
      render();
      ctx.mount('modal').appendChild(sheet);
    };
    const button = document.createElement('button');
    button.textContent = 'Looks';
    button.style.cssText = 'position:absolute;right:8px;bottom:60px;min-width:44px;min-height:44px;pointer-events:auto';
    button.onclick = open;
    ctx.mount('hud').appendChild(button);
  },
};
