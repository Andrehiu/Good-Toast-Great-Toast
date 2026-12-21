// Draw the current stage to a PNG and hand it to the browser as a local download. No network, nothing stored.
import { framePhoto } from '../../art/photo/frame';
import { app } from '../../ui/stage';

export function drawPhoto(ready: () => void): HTMLCanvasElement {
  return framePhoto(app.renderer.extract.canvas(app.stage) as HTMLCanvasElement, ready);
}

export function savePhoto(name = 'good-toast-photo.png'): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#photo-modal canvas')
    ?? app.renderer.extract.canvas(app.stage) as HTMLCanvasElement;
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = name;
  a.click();
}
