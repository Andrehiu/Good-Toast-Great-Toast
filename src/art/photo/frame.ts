import overlay from './photo-atlas.svg?no-inline';
import './photo.css';

// Only request the same-origin artwork when the photo is offered.
export function framePhoto(stage: HTMLCanvasElement, ready: () => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 600;
  canvas.setAttribute('aria-label', 'Café keepsake with a toast sticker and coffee stamp');
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff8e6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(1112 / stage.width, 448 / stage.height);
  const w = stage.width * scale;
  const h = stage.height * scale;
  ctx.drawImage(stage, 600 - w / 2, 266 - h / 2, w, h);
  const art = new Image();
  art.onload = () => {
    ctx.drawImage(art, 0, 0);
    ready();
  };
  // Offline on first use: keep the stage photo available without the decoration.
  art.onerror = ready;
  art.src = overlay;
  return canvas;
}
