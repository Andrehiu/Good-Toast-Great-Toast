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

/** Each cut: the half's polygon (local units), the cut line, the normal pointing from each half into the gap,
 *  and the stretch of the line from the top crust to the slice's own shadow below it, where the gap is shaded. */
const CUTS: Record<Cut, { a: number[]; b: number[]; line: [number, number][]; n: [number, number][]; onSlice: [number, number][] }> = {
  rect: { a: [-10, -10, 50, -10, 50, 110, -10, 110], b: [50, -10, 110, -10, 110, 110, 50, 110], line: [[50, -10], [50, 110]], n: [[1, 0], [-1, 0]], onSlice: [[50, 11], [50, 101]] },
  tri: { a: [-10, -10, 110, 110, -10, 110], b: [-10, -10, 110, -10, 110, 110], line: [[-10, -10], [110, 110]], n: [[Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2]], onSlice: [[15, 15], [97, 97]] },
};
/** How far each half slides apart when fully open, in slice units. */
const GAP = 5.5;
// A band along the cut line on the gap side of a half, from `from` to `to` units out: part of that half's cut face.
function band(cut: Cut, side: number, to: number, from = 0): number[] {
  const [[x0, y0], [x1, y1]] = CUTS[cut].line as [[number, number], [number, number]];
  const [nx, ny] = CUTS[cut].n[side]!;
  return [x0 + nx * from, y0 + ny * from, x1 + nx * from, y1 + ny * from, x1 + nx * to, y1 + ny * to, x0 + nx * to, y0 + ny * to];
}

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

// A cut face: the crumb, a toasted edge where the top surface meets the cut, and thin slices of whatever
// toppings the cut went through. Each sits in a band along the cut, masked, growing as the halves open.
interface Face {
  root: Container;
  crumb: Graphics;
  toastEdge: Graphics;
  topEdge: Graphics;
  toppings: Container;
}
interface Half {
  wrap: Container;
  face: Face;
  body: Container;
  bodyMask: Graphics | null;
  stack: Stack;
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
  private readonly halves: Half[] = [];
  private readonly gapShadow = new Graphics();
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

  private buildHalf(): Half {
    const wrap = new Container();
    const body = new Container();
    const stack = this.buildStack();
    body.addChild(stack.root);
    const face = this.buildFace();
    // the face sits in the gap, outside the half's own polygon, so it draws after the body
    wrap.addChild(body, face.root);
    this.addChild(wrap);
    return { wrap, face, body, bodyMask: null, stack };
  }

  private buildFace(): Face {
    const root = new Container();
    root.visible = false;
    const masked = (...children: Sprite[]): [Container, Graphics] => {
      const c = root.addChild(new Container());
      if (children.length) c.addChild(...children);
      const m = c.addChild(new Graphics());
      c.mask = m;
      return [c, m];
    };
    // opaque toasted crumb with pores and a crust lip, shaped like the slice, so it ends at the crust
    const [, crumb] = masked(this.sprite('bread-cutface'));
    const toast = this.sprite('bread-brown-fill');
    toast.tint = 0xd9a873;
    toast.alpha = 0.75;
    const [, toastEdge] = masked(toast);
    const [toppings, topEdge] = masked();
    return { root, crumb, toastEdge, topEdge, toppings };
  }

  // The toppings' own cut edges: copies of the egg and melted cheese, slightly shaded, in the thinnest band.
  private fillFaceToppings(face: Face): void {
    face.toppings.removeChildren().forEach((c) => c !== face.topEdge && c.destroy());
    face.toppings.addChild(face.topEdge);
    for (const l of toastLayers(this.look)) {
      if (l.cls !== 'toast-top') continue;
      const s = face.toppings.addChildAt(this.sprite(l.sprite), 0);

    }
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
    for (const h of this.halves) {
      this.buildToppings(h.stack);
      if (this.look.cut) this.fillFaceToppings(h.face);
    }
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
    const [a, b] = this.halves as [Half, Half];
    b.wrap.visible = !!cut;
    for (const [i, h] of [a, b].entries()) {
      if (h.bodyMask) {
        h.body.mask = null;
        h.bodyMask.destroy();
        h.bodyMask = null;
      }
      if (cut) {
        h.bodyMask = h.body.addChild(new Graphics().poly(CUTS[cut][i === 0 ? 'a' : 'b']).fill(0xffffff));
        h.body.mask = h.bodyMask;
        this.fillFaceToppings(h.face);
      }
    }
    this.addChildAt(this.gapShadow, 0);
    this.open = this.openAmount;
  }

  get open(): number {
    return this.openAmount;
  }
  /** 0 halves together, 1 slid apart, each showing its cut face over a soft shadow in the gap. */
  set open(o: number) {
    this.openAmount = o;
    const cut = this.look.cut;
    this.gapShadow.clear();
    this.halves.forEach((h, i) => {
      h.face.root.visible = !!cut && o > 0;
      if (!cut) {
        h.wrap.position.set(0, 0);
        return;
      }
      const [nx, ny] = CUTS[cut].n[i]!;
      const d = GAP * o;
      h.wrap.position.set(-nx * d, -ny * d);
      // The face is about 70% of the half's travel deep. From the top surface down: a thin slice of the toppings,
      // the toasted top of the bread, then crumb.
      const t = d * 0.7;
      const tops = h.stack.tops.children.length ? Math.min(1.3, t * 0.3) : 0;
      const toasted = tops + Math.min(0.5, t * 0.14);
      h.face.topEdge.clear().poly(band(cut, i, tops)).fill(0xffffff);
      h.face.toastEdge.clear().poly(band(cut, i, toasted, tops)).fill(0xffffff);
      h.face.crumb.clear().poly(band(cut, i, t)).fill(0xffffff);
    });
    if (cut && o > 0) {
      // a soft shadow along the gap, on the slice only: two bands, darker in the middle
      const [[x0, y0], [x1, y1]] = CUTS[cut].onSlice as [[number, number], [number, number]];
      const [nx, ny] = CUTS[cut].n[0]!;
      for (const [w, alpha] of [[GAP * o, 0.22], [GAP * o * 0.45, 0.28]] as const) {
        this.gapShadow.poly([x0 - nx * w, y0 - ny * w, x1 - nx * w, y1 - ny * w, x1 + nx * w, y1 + ny * w, x0 + nx * w, y0 + ny * w]).fill({ color: 0x6b3a1a, alpha });
      }
    }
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
