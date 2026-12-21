// Placeholder art: a dashed box with a label, until Codex draws the real sprite.
export function placeholder(label: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'placeholder';
  el.textContent = label;
  el.style.cssText = 'border:2px dashed #875537;background:#fffaf2cc;color:#5b3a2c;font:700 12px sans-serif;padding:4px 8px;display:inline-block;pointer-events:none';
  return el;
}
