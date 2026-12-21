import { Sprite, Texture, type Container } from 'pixi.js';
import chairs from './chairs.svg';
import hours from './hours.svg';
import knife from './knife.svg';
import pan2 from './pan2.svg';
import './stations.css';

// Same world coordinates as the kitchen. Leave the pan centre clear for the egg.
const art = {
  chairs: [chairs, 'Comfy chairs', 10, 160, 145, 85],
  hours: [hours, 'Longer hours', 334, 155, 113, 84],
  pan2: [pan2, 'Second pan', 557, 42, 95, 95],
} as const;

let wide: Texture | undefined;

export function applyWideKnife(room: Container, original: Texture): void {
  const blade = room.children.find(child => child instanceof Sprite && child.texture === original);
  if (!(blade instanceof Sprite)) return;
  const apply = (texture: Texture) => {
    if (blade.destroyed) return;
    const { width, height } = blade;
    blade.texture = texture;
    blade.setSize(width, height);
  };
  if (wide) return apply(wide);
  const image = new Image();
  image.onload = () => {
    wide = Texture.from(image);
    apply(wide);
  };
  image.src = knife;
}

export function stationArt(slot: keyof typeof art): HTMLImageElement {
  const [src, alt, x, y, width, height] = art[slot];
  const image = document.createElement('img');
  image.src = src;
  image.alt = alt;
  image.dataset.upgrade = slot;
  image.draggable = false;
  image.style.cssText = `position:absolute;left:${x / 888 * 100}%;top:${(y - 27) / 410 * 100}%;width:${width / 888 * 100}%;height:${height / 410 * 100}%`;
  return image;
}
