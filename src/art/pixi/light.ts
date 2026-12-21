import { Texture } from 'pixi.js';

// One shared texture per fixed layout. Leave a margin for the tiled wall on wide screens.
export const margin = 512;
let light: Texture | undefined;

export function litWall(
  tile: Texture, width: number, height: number,
  tubs: readonly (readonly [number, number, number])[],
  slots: { xs: number[]; y: number; w: number; h: number },
): Texture {
  if (!light) {
    const canvas = document.createElement('canvas');
    canvas.width = width + 2 * margin;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.translate(margin, 0);
    // The wall occupies its own atlas page. Composite once instead of blending
    // another transparent screen-sized quad over the tile every frame.
    const tileWidth = Math.round(height * tile.width / tile.height);
    const { x, y, width: w, height: h } = tile.frame;
    const scale = tile.source.resolution;
    for (let left = -Math.ceil(margin / tileWidth) * tileWidth; left < width + margin; left += tileWidth) {
      ctx.drawImage(tile.source.resource, x * scale, y * scale, w * scale, h * scale, left, -28, tileWidth, height);
    }
    const join = height * 150 / 390 - 28; // bottom of the trim on the wall tile
    const wood = ctx.createLinearGradient(0, join, 0, height);
    wood.addColorStop(0, '#67301bb8');
    wood.addColorStop(.07, '#883f228a');
    wood.addColorStop(.35, '#a3542d68');
    wood.addColorStop(.83, '#ffbc641f');
    wood.addColorStop(1, '#ffdf9088');
    ctx.fillStyle = wood;
    ctx.fillRect(-margin, join, canvas.width, height - join);

    function pool(x: number, y: number, rx: number, ry: number, color: string) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx, ry);
      const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      fade.addColorStop(0, color);
      fade.addColorStop(1, color.slice(0, 7) + '00');
      ctx.fillStyle = fade;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    pool(185, 95, 370, 235, '#fff398b0');
    pool(217, 184, 220, 64, '#ffdb7966');
    for (const x of [-130, width + 130]) pool(x, 320, 395, 480, '#742b1d45');

    // Contact at the base, then a longer penumbra down and to the right.
    function cast(x: number, y: number, radius: number) {
      pool(x + 15, y + 6, radius * 1.32, 19, '#59241184');
      pool(x + 4, y, radius, 9, '#49221488');
    }
    cast(69, 151, 56);
    cast(225, 177, 78);
    cast(389, 145, 48);
    cast(554, 144, 103);
    cast(744, 348, 34);
    cast(842, 363, 41);
    for (const [x, y, w] of tubs) cast(x + w / 2, y + w * .88, w * .44);
    // Recess the mats into the wood, leaving the plus signs in the UI.
    for (const left of slots.xs) {
      ctx.save();
      ctx.translate(left, slots.y);
      const rim = (dx: number, dy: number, dw: number, dh: number, radius: number, color: string) => {
        ctx.beginPath();
        ctx.roundRect(dx, dy, slots.w - dw, slots.h - dh, radius);
        ctx.fillStyle = color;
        ctx.fill();
      };
      rim(0, 2, 0, 0, 24, '#ffe4ae');
      rim(0, 0, 0, 0, 24, '#99603c');
      rim(2, 3, 4, 5, 22, '#d69c68');
      rim(5, 9, 8, 12, 20, '#f2ce98');
      rim(8, 13, 13, 18, 18, '#ffedc7');
      ctx.restore();
    }
    light = Texture.from(canvas);
  }
  return light;
}
