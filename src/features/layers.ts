// Named overlay layers inside #app. Features draw into a layer by name; this file owns where layers sit.
export const LAYER_NAMES = ['cafe-back', 'cafe-front', 'hud', 'modal'] as const;
export type LayerName = (typeof LAYER_NAMES)[number];

// z-index sits between the existing page parts: back < hatch(5) < front < hud(8) < popups(20) < modal.
const Z: Record<LayerName, number> = { 'cafe-back': 1, 'cafe-front': 6, hud: 9, modal: 25 };
const made = new Map<LayerName, HTMLElement>();

export function mountLayers(root: HTMLElement): void {
  for (const name of LAYER_NAMES) {
    const el = document.createElement('div');
    el.id = `layer-${name}`;
    el.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:${Z[name]}`;
    root.appendChild(el);
    made.set(name, el);
  }
}

export function mount(name: string): HTMLElement {
  const el = made.get(name as LayerName);
  if (!el) throw new Error(`unknown layer "${name}"; use one of ${LAYER_NAMES.join(', ')}`);
  return el;
}
