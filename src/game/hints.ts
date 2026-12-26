import { BURNT, EGG_BURNT, EGG_READY, LEVELS, recipe } from './content';
import { AVOCADO_TAPS, coverage } from './plate';
import type { Day } from './types';

const tips = {
  order: 'Tap *Huh?* for a clearer order',
  bread: 'Drag *bread* into a toaster',
  soft: 'Drag *bread* straight to a plate',
  dial: 'Tap the *dial* for',
  lever: 'Pull the *lever* down',
  prep: 'While toasting, tap *spread*',
  plate: 'Drag popped *toast* onto a plate',
  spread: 'Tap the *spread*, then rub the toast',
  smash: 'Tap *avocado*, then tap the toast 5 times',
  egg: 'Drag an *egg* into a pan',
  ready: 'Drag the *egg* onto your toast',
  topping: 'Tap *cheese*, then rub up and down',
  knife: 'Tap the *knife*, then swipe',
  send: 'Swipe the *plate* up',
  serve: 'Drag this *plate* to the customer',
  bin: 'Drag burnt *food* to the bottom edge',
};
export type Tip = keyof typeof tips;
export const isTip = (v: unknown): v is Tip => typeof v === 'string' && Object.hasOwn(tips, v);
export interface Hint { id: Tip; target: string; text: string }

// Only suggest the current action. A previously learned step must not expose a later step early.
export function nextHint(day: Day, kitchen: boolean, seen: ReadonlySet<Tip>): Hint | null {
  const tip = (id: Tip, target: string, text = tips[id]): Hint | null => seen.has(id) ? null : { id, target, text };
  const c = day.customer;
  if (!c || day.over) return null;
  if (!kitchen && c.state === 'talking' && !c.askedHuh) return tip('order', 'huh');
  if (c.state !== 'waiting') return null;
  if (!kitchen) return day.tray.length ? tip('serve', 'landed0') : null;
  const item = c.items.find(i => !i.done);
  if (!item || day.tray.length) return null;
  const slot = day.slots.findIndex(Boolean);
  const plate = day.slots[slot];
  if (!plate) {
    const idx = day.toasters.findIndex(t => t.bread !== null);
    const t = day.toasters[idx];
    if (!t) return tip(item.level ? 'bread' : 'soft', 'bin');
    if (t.on) {
      const spread = recipe(item.recipe).spreads[0];
      return spread ? tip('prep', 'tub:' + spread, tips.prep.replace('spread', spread)) : null;
    }
    if (t.bread! >= BURNT) return tip('bin', 'toast' + idx);
    if (t.poppedAt !== null) return tip('plate', 'toast' + idx);
    if (item.level && t.dial !== item.level) return tip('dial', 'dial' + idx, tips.dial + ' ' + LEVELS[item.level]!.name);
    return tip('lever', 'lever' + idx);
  }
  const target = 'plate' + slot;
  if (plate.doneness >= BURNT) return tip('bin', target);
  if (plate.cut) return tip('send', target);
  const order = recipe(item.recipe);
  for (const name of order.spreads) {
    const layer = plate.spreads.find(l => l.kind === name);
    if (layer && (layer.mashTaps === undefined ? coverage(layer) >= 80 : layer.mashTaps >= AVOCADO_TAPS)) continue;
    // Avocado is smashed with taps, so knowing how to rub butter on does not teach it.
    return name === 'avocado' ? tip('smash', 'tub:avocado') : tip('spread', 'tub:' + name, tips.spread.replace('spread', name));
  }
  if (order.tops.includes('egg') && !plate.tops.includes('egg')) {
    const idx = day.pans.findIndex(p => p.egg !== null);
    if (idx < 0) return tip('egg', 'carton');
    const seconds = day.pans[idx]!.egg!;
    if (seconds < EGG_READY) return null;
    return tip(seconds >= EGG_BURNT ? 'bin' : 'ready', 'panegg' + idx);
  }
  if (order.tops.includes('cheese') && !plate.tops.includes('cheese')) return tip('topping', 'tub:cheese');
  return tip('knife', 'knife', tips.knife + (item.cut === 'tri' ? ' diagonally' : ' straight'));
}
