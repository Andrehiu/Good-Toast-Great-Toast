// Features are folders: src/features/<name>/index.ts exports `feature`. Adding one needs no edit to a shared file.
import { saveProgress } from '../ui/persist';
import { ui } from '../ui/state';
import type { Progress } from '../game/types';
import { on, emit, type FeatureEvent } from './events';
import { isOn, type FlagId } from './flags';
import { mount } from './layers';

export interface FeatureCtx {
  getProgress(): Progress;
  /** Change progress and save it. */
  update(fn: (p: Progress) => void): void;
  extras<T>(id: FlagId): T;
  setExtras(id: FlagId, v: unknown): void;
  on(event: FeatureEvent, cb: (arg?: unknown) => void): void;
  mount(name: string): HTMLElement;
}

export interface Feature {
  id: FlagId;
  init(ctx: FeatureCtx): void;
}

export const ctx: FeatureCtx = {
  getProgress: () => ui.progress,
  update(fn) {
    fn(ui.progress);
    saveProgress(ui.progress);
  },
  extras: <T,>(id: FlagId): T => ui.progress.extras?.[id] as T,
  setExtras(id, v) {
    ui.progress.extras = { ...ui.progress.extras, [id]: v };
    saveProgress(ui.progress);
  },
  on,
  mount,
};

/** Call every feature whose flag is on. Run once at boot, after the layers exist. */
export function initFeatures(modules: Record<string, { feature?: Feature }>): void {
  for (const mod of Object.values(modules)) {
    if (mod.feature && isOn(mod.feature.id)) mod.feature.init(ctx);
  }
}

export function loadFeatures(): void {
  initFeatures(import.meta.glob<{ feature?: Feature }>('./*/index.ts', { eager: true }));
}

export { emit };
