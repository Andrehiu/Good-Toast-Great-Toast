// DishView: one toast as a Pixi container, drawn by the same rules as the DOM stack (../dish.ts):
// one camera, shapes from the slice, contact shadows baked into each topping, one warm grade on top.
// Local units are the toast viewBox: the slice spans 0..100, the box -10..110. Scale the view to size it.
import { Container, Graphics, MeshPlane, RenderTexture, Sprite, Texture, type Renderer } from 'pixi.js';
import { toastLayers, type Cut, type Spread, type ToastLook, type Topping } from '../dish';
import type { SpriteName } from '../index';
import type { Art } from './atlas';

const BOX = 120;
const MIN = -10;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Where each half of a cut sits (polygon in local units), how far it slides open, and where its crumb face peeks out. */
const CUTS: Record<Cut, { a: number[]; b: number[]; open: [number, number][]; face: [number, number][] }> = {
  rect: { a: [-10, -10, 50, -10, 50, 110, -10, 110], b: [50, -10, 110, -10, 110, 110, 50, 110], open: [[-2.4, 0], [2.4, 0]], face: [[2.2, 2.4], [-2.2, 2.4]] },
  tri: { a: [-10, -10, 110, 110, -10, 110], b: [-10, -10, 110, -10, 110, 110], open: [[-2.2, 2.2], [2.2, -2.2]], face: [[3.1, 1.2], [-1.2, 3.1]] },
};

// A soft white brush for painting spreads; white keeps red and alpha equal, so it masks the same either way.
let brushTexture: Texture | null = null;
function brush(): Texture {
  if (!brushTexture) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 8, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,.6)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    brushTexture = Texture.from(c);
  }
  return brushTexture;
}

interface Stack {
  root: Container;
  side: Sprite;
  edge: Sprite;
  fill: Sprite;
  char: Sprite;
  crumb: Sprite;
  spread: Sprite | null;
  tops: Container;
  cheese: { slice: Sprite; mesh: MeshPlane; rest: Float32Array; bulge: [number, number] | null } | null;
}

export interface DishLook extends ToastLook {
  /** 0 a fresh cheese slice, 1 fully melted. Default 1. */
  melt?: number;
  /** Cover the whole crumb with the spread now, instead of painting it in. */
  spreadFilled?: boolean;
}

export class DishView extends Container {
  private readonly art: Art;
  private look: DishLook;
  private readonly halves: { wrap: Container; face: Container; body: Container; stack: Stack }[] = [];
  private readonly coverage: RenderTexture;
  private readonly brushSprite = new Sprite(brush());
  private openAmount = 0;

  constructor(art: Art, look: DishLook) {
    super();
    this.art = art;
    this.look = { melt: 1, ...look };
    this.coverage = RenderTexture.create({ width: 240, height: 240 });
    this.brushSprite.anchor.set(0.5);
    for (let k = 0; k < 2; k++) this.halves.push(this.buildHalf());
    if (look.spreadFilled) this.fillSpread();
    this.setCut(look.cut ?? null);
    this.doneness = look.doneness;
    this.melt = this.look.melt!;
  }

  private sprite(name: SpriteName): Sprite {
    const s = new Sprite(this.art.tex(name));
    s.position.set(MIN, MIN);
    s.width = s.height = BOX;
    return s;
  }

  private buildHalf(): DishView['halves'][number] {
    const wrap = new Container();
    const face = new Container();
    face.addChild(this.sprite('bread-cutface'));
    face.visible = false;
    const body = new Container();
    const stack = this.buildStack();
    body.addChild(stack.root);
    wrap.addChild(face, body);
    this.addChild(wrap);
    return { wrap, face, body, stack };
  }

  // Bread, spread, crust, toppings, grade: the order the DOM stack uses.
  private buildStack(): Stack {
    const root = new Container();
    const layer = (name: SpriteName): Sprite => root.addChild(this.sprite(name));
    const side = layer('bread-side');
    layer('bread-slice');
    const edge = layer('bread-brown-edge');
    const fill = layer('bread-brown-fill');
    const char = layer('bread-char');
    const crumb = layer('bread-crumb');
    let spread: Sprite | null = null;
    if (this.look.spread) {
      spread = layer(`spread-${this.look.spread}`);
      // the spread shows only where it has been rubbed: masked by the painted coverage
      const mask = root.addChild(new Sprite(this.coverage));
      mask.position.set(MIN, MIN);
      mask.width = mask.height = BOX;
      spread.mask = mask;
    }
    layer('bread-crust');
    const tops = root.addChild(new Container());
    const grade = layer('bread-grade-mul');
    const stack: Stack = { root, side, edge, fill, char, crumb, spread, tops, cheese: null };
    this.buildToppings(stack);
    return stack;
  }

  private buildToppings(stack: Stack): void {
    stack.tops.removeChildren().forEach((c) => c.destroy());
    stack.cheese = null;
    for (const l of toastLayers(this.look)) {
      if (l.cls !== 'toast-top') continue;
      if (!l.sprite.startsWith('cheese')) {
        stack.tops.addChild(this.sprite(l.sprite));
        continue;
      }
      // Melting cheese: a mesh of the melted outline, pulled in to the fresh slice's square and let go as it melts
      const slice = this.sprite('cheese-slice');
      const mesh = new MeshPlane({ texture: this.art.tex(l.sprite), verticesX: 12, verticesY: 12 });
      mesh.position.set(MIN, MIN);
      mesh.scale.set(BOX / mesh.texture.width);
      const rest = Float32Array.from(mesh.geometry.positions);
      const overEgg = l.sprite.startsWith('cheese-on-egg');
      stack.tops.addChild(mesh, slice);
      stack.cheese = { slice, mesh, rest, bulge: overEgg ? [(52 - MIN) / BOX, (50 - MIN) / BOX] : null };
    }
  }

  get doneness(): number {
    return this.look.doneness;
  }
  /** 0 soft bread to 1 burnt. Browning starts at the crust and moves in. */
  set doneness(d: number) {
    this.look.doneness = d;
    const shade = Math.round(255 * (1 - d * 0.55));
    for (const { stack: s } of this.halves) {
      s.edge.alpha = clamp01(d * 2.5);
      s.fill.alpha = clamp01((d - 0.15) * 1.6);
      s.char.alpha = clamp01((d - 0.65) * 2.86);
      s.crumb.alpha = 1 - Math.min(0.6, clamp01((d - 0.7) * 2));
      s.side.tint = (shade << 16) | (shade << 8) | shade;
    }
  }

  /** Rub the spread in at (x, y) in slice units, with a soft brush of radius r. */
  paintSpread(x: number, y: number, r = 13): void {
    const b = this.brushSprite;
    b.position.set((x - MIN) * 2, (y - MIN) * 2);
    b.width = b.height = r * 4;
    this.renderer().render({ container: b, target: this.coverage, clear: false });
  }

  fillSpread(): void {
    const g = new Graphics().rect(0, 0, 240, 240).fill(0xffffff);
    this.renderer().render({ container: g, target: this.coverage, clear: false });
    g.destroy();
  }

  /** Add a topping on top of what's there. Cheese after an egg wraps the yolk. */
  addTopping(t: Topping): void {
    this.look = { ...this.look, toppings: [...(this.look.toppings ?? []), t] };
    for (const h of this.halves) this.buildToppings(h.stack);
    this.melt = t.kind === 'cheese' ? 0 : this.look.melt!;
  }

  get melt(): number {
    return this.look.melt!;
  }
  /** Cheese from a fresh slice (0) to melted over the toast and any egg (1). */
  set melt(m: number) {
    this.look.melt = m;
    for (const { stack } of this.halves) {
      const c = stack.cheese;
      if (!c) continue;
      // the melted mesh is fully in before the slice goes, so they never double-expose
      c.mesh.alpha = smooth(0, 0.3, m);
      c.slice.alpha = 1 - smooth(0.3, 0.45, m);
      const pos = c.mesh.geometry.positions;
      const w = c.mesh.texture.width, h = c.mesh.texture.height;
      const k = smooth(0, 1, m);
      for (let i = 0; i < pos.length; i += 2) {
        const u = c.rest[i]! / w, v = c.rest[i + 1]! / h;
        // fresh: squeezed into the slice's square; melted: the drape with its drips
        const fu = 0.5 + (u - 0.5) * 0.78, fv = 0.25 + v * 0.66;
        let x = fu + (u - fu) * k, y = fv + (v - fv) * k;
        // while it melts it sags a little, more at the bottom
        y += Math.sin(Math.PI * k) * 0.02 * v * Math.sin(u * Math.PI * 3);
        // over an egg, the cheese bulges up around the yolk
        if (c.bulge) {
          const d = Math.hypot(u - c.bulge[0], v - c.bulge[1]);
          y -= k * 0.025 * Math.exp(-((d / 0.16) ** 2));
        }
        pos[i] = x * w;
        pos[i + 1] = y * h;
      }
      c.mesh.geometry.getBuffer('aPosition').update();
    }
  }

  /** Cut the toast (or put it back whole with null). The halves stay together until `open` rises. */
  setCut(cut: Cut | null): void {
    if (cut) this.look.cut = cut;
    else delete this.look.cut;
    const [a, b] = this.halves as [DishView['halves'][number], DishView['halves'][number]];
    b.wrap.visible = !!cut;
    for (const [i, h] of [a, b].entries()) {
      for (const part of [h.face, h.body]) {
        if (part.mask) {
          const m = part.mask as Graphics;
          part.mask = null;
          m.destroy();
        }
        if (cut) {
          const m = new Graphics().poly(CUTS[cut][i === 0 ? 'a' : 'b']).fill(0xffffff);
          part.addChild(m);
          part.mask = m;
        }
      }
    }
    this.open = this.openAmount;
  }

  get open(): number {
    return this.openAmount;
  }
  /** 0 halves together, 1 slid apart with the crumb face showing. */
  set open(o: number) {
    this.openAmount = o;
    const cut = this.look.cut;
    this.halves.forEach((h, i) => {
      const [ox, oy] = cut ? CUTS[cut].open[i]! : [0, 0];
      const [fx, fy] = cut ? CUTS[cut].face[i]! : [0, 0];
      h.wrap.position.set(ox * o, oy * o);
      h.face.visible = !!cut && o > 0;
      h.face.alpha = clamp01(o * 2);
      h.face.position.set(fx * o, fy * o);
    });
  }

  private renderer(): Renderer {
    return this.art.renderer;
  }

  override destroy(): void {
    this.coverage.destroy(true);
    this.brushSprite.destroy();
    super.destroy({ children: true });
  }
}
