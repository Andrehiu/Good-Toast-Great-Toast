// The photo offer: placeholder frame plus Save / Skip. Save downloads a PNG made on this device; nothing is sent anywhere.
import { placeholder } from '../placeholder';

export function showPhotoModal(layer: HTMLElement, save: () => void): void {
  const box = document.createElement('div');
  box.id = 'photo-modal';
  box.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;background:#0008;pointer-events:auto';
  const card = document.createElement('div');
  card.style.cssText = 'display:grid;gap:8px;justify-items:center;background:#fff6e8;padding:12px 16px;border-radius:12px;font:700 14px sans-serif;color:#5b3a2c';
  const title = document.createElement('div');
  title.textContent = 'Great day! Keep a photo?';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px';
  const done = (): void => box.remove();
  const mk = (label: string, fn: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => {
      fn();
      done();
    };
    return b;
  };
  row.append(mk('Save photo', save), mk('Skip', () => {}));
  card.append(title, placeholder('frame'), row);
  box.append(card);
  layer.append(box);
}
