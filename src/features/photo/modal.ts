// The photo offer: keepsake frame plus Save / Skip. Save downloads a PNG made on this device; nothing is sent anywhere.
import { drawPhoto } from './capture';

export function showPhotoModal(layer: HTMLElement, save: () => void): void {
  const box = document.createElement('div');
  box.id = 'photo-modal';
  const card = document.createElement('div');
  card.className = 'photo-card';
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
  const saveButton = mk('Save photo', save);
  saveButton.disabled = true;
  const preview = drawPhoto(() => { saveButton.disabled = false; });
  row.append(saveButton, mk('Skip', () => {}));
  card.append(title, preview, row);
  box.append(card);
  layer.append(box);
}
