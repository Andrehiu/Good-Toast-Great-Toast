// Grading and pay, using the prototype's formulas. Mistakes lower the tip, never below half the price.
import { BURNT, EGG_BURNT, EGG_CRISP, EGG_READY, REGULARS, levelTarget, recipe } from './content';
import { AVOCADO_TAPS, CHEESE_HALF, coverage, layerOf } from './plate';
import type { Grade, Issue, OrderItem, Plate } from './types';

export interface Graded {
  grade: Grade;
  /** Doneness tip: +50% perfect, +20% good, 0 okay, -30% off or burnt. */
  tip: number;
}

export function grade(doneness: number, target: number): Graded {
  if (doneness >= BURNT) return { grade: 'Burnt', tip: -0.3 };
  if (target === 0) return doneness <= 1 ? { grade: 'Perfect', tip: 0.5 } : { grade: 'Off', tip: -0.3 };
  const e = Math.abs(doneness - target);
  if (e <= 4) return { grade: 'Perfect', tip: 0.5 };
  if (e <= 10) return { grade: 'Good', tip: 0.2 };
  if (e <= 18) return { grade: 'Okay', tip: 0 };
  return { grade: 'Off', tip: -0.3 };
}

export interface Score {
  grade: Grade;
  /** Pay as a share of the recipe price. */
  mult: number;
  perfect: boolean;
  issues: Issue[];
  pay: number;
}

/** Share of patience left, 1 down to 0. */
export const patienceLeft = (now: number, since: number | null, patience: number): number =>
  since === null ? 1 : Math.max(0, 1 - (now - since) / patience);

export function scorePlate(plate: Plate, item: OrderItem, patience: number, regular: string | null): Score {
  const r = recipe(item.recipe);
  const { grade: gn, tip } = grade(plate.doneness, levelTarget(item.level));
  const issues: Issue[] = [];

  const spreadPenalty =
    r.spreads.reduce((sum, kind) => {
      const layer = layerOf(plate, kind);
      return sum + (!layer ? 0.2 : (layer.mashTaps !== undefined ? layer.mashTaps < AVOCADO_TAPS : coverage(layer) < 80) ? 0.1 : 0);
    }, 0) + (plate.spreads.some((l) => !r.spreads.includes(l.kind)) ? 0.1 : 0);
  const topsOk = [...plate.tops].sort().join() === [...r.tops].sort().join()
    && (!r.tops.includes('cheese') || plate.grated === undefined || plate.grated >= CHEESE_HALF);
  const cutOk = plate.cut === item.cut;
  const eggPenalty =
    plate.tops.includes('egg') && r.tops.includes('egg') && plate.egg !== null
      ? plate.egg < EGG_READY ? 0.2 : plate.egg < EGG_CRISP ? 0 : plate.egg < EGG_BURNT ? 0.1 : 0.3
      : 0;

  if (gn === 'Burnt') issues.push('burnt');
  else if (gn === 'Off' || gn === 'Okay') issues.push(levelTarget(item.level) === 0 ? 'toasted' : plate.doneness < levelTarget(item.level) ? 'pale' : 'dark');
  if (spreadPenalty) {
    const wrongKind = r.spreads.some((k) => !layerOf(plate, k)) || plate.spreads.some((l) => !r.spreads.includes(l.kind));
    issues.push(wrongKind ? 'spread' : 'patchy');
  }
  if (eggPenalty) issues.push((plate.egg ?? 0) < EGG_READY ? 'runny' : 'eggburnt');
  if (!topsOk) issues.push('tops');
  if (!cutOk) issues.push('cut');
  if (patience < 0.5) issues.push('slow');

  const wait = patience >= 0.5 ? 0 : patience >= 0.2 ? 0.15 : 0.3;
  let mult = Math.max(0.5, 1 + tip - spreadPenalty - eggPenalty - (topsOk ? 0 : 0.2) - (cutOk ? 0 : 0.2) - wait);
  const perfect = gn === 'Perfect' && !spreadPenalty && !eggPenalty && topsOk && cutOk;

  const reg = REGULARS.find((x) => x.id === regular);
  if (reg?.tipBoost && mult > 1) mult = 1 + (mult - 1) * reg.tipBoost;
  if (reg?.critic) mult = perfect ? mult * 1.33 : Math.max(0.5, mult - 0.2);
  return { grade: gn, mult, perfect, issues, pay: r.price * mult };
}
