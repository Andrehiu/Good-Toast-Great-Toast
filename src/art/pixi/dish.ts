// DishView: one toast as a Pixi container, drawn by the same rules as the DOM stack (../dish.ts):
// one camera, shapes from the slice, contact shadows baked into each topping, one warm grade on top.
// Local units are the toast viewBox: the slice spans 0..100, the box -10..110. Scale the view to size it.
import { Container, Graphics, Matrix, MeshPlane, RenderTexture, Sprite, Texture, type Renderer } from 'pixi.js';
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

/** Each cut: the two halves' polygons (local units), the normal from each half toward the other,
 *  and each half's centre, which it turns about as it moves away. */
const CUTS: Record<Cut, { poly: [number[], number[]]; n: [number, number][]; centre: [number, number][] }> = {
  rect: { poly: [[-10, -10, 50, -10, 50, 110, -10, 110], [50, -10, 110, -10, 110, 110, 50, 110]], n: [[1, 0], [-1, 0]], centre: [[25, 54], [75, 54]] },
  tri: { poly: [[-10, -10, 110, 110, -10, 110], [-10, -10, 110, -10, 110, 110]], n: [[Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2]], centre: [[30, 70], [70, 30]] },
};
/** Fully open: each half moves 5 units (5% of the slice) away and turns 1 degree (at 2 the gap pinched shut at one end); its crumb face shows 2 units deep. */
const MOVE = 5;
const TURN = Math.PI / 180;
const FACE = 2;
const CRUMB = 0xe8c890;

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

// A cut dish: the finished stack rendered once into a texture, shown as two halves. Each half draws three
// copies of its own masked silhouette: the crumb face (tinted, nudged toward the gap so only a thin edge shows
// past the cut, and clipped to the slice) and the half itself. One unsplit shadow lies under both.
interface CutHalf {
  root: Container;
  face: Container;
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
  private readonly stack: Stack;
  private cutView: { texture: RenderTexture; silhouette: RenderTexture; shadow: Sprite; halves: CutHalf[] } | null = null;
  private readonly coverage: RenderTexture;
  private readonly dabs = new Container();
  private openAmount = 0;

  constructor(art: Art, look: DishLook) {
    super();
    this.art = art;
    this.look = { melt: 1, ...look };
    this.coverage = RenderTexture.create({ width: 240, height: 240 });
    this.stack = this.buildStack();
    this.addChild(this.stack.root);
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
    const s = this.stack;
    s.edge.alpha = clamp01(d * 2.5);
    s.fill.alpha = clamp01((d - 0.15) * 1.6);
    s.char.alpha = clamp01((d - 0.65) * 2.86);
    s.crumb.alpha = 1 - Math.min(0.6, clamp01((d - 0.7) * 2));
    s.side.tint = (shade << 16) | (shade << 8) | shade;
    this.redrawCut();
  }

  /** Rub the spread in at (x, y) in slice units, with a soft brush of radius r. */
  paintSpread(x: number, y: number, r = 13): void {
    this.paintSpreads([[x, y]], r);
  }

  /** Rub in several dabs with one render pass, in order, so a long stroke costs one render target switch. */
  paintSpreads(points: readonly (readonly [number, number])[], r = 13): void {
    if (!points.length) return;
    const dabs = this.dabs;
    while (dabs.children.length < points.length) {
      const b = new Sprite(brush());
      b.anchor.set(0.5);
      dabs.addChild(b);
    }
    dabs.children.forEach((c, i) => {
      const b = c as Sprite;
      b.visible = i < points.length;
      const p = points[i];
      if (!p) return;
      b.position.set((p[0] - MIN) * 2, (p[1] - MIN) * 2);
      b.width = b.height = r * 4;
    });
    this.renderer().render({ container: dabs, target: this.coverage, clear: false });
    this.redrawCut();
  }

  fillSpread(): void {
    const g = new Graphics().rect(0, 0, 240, 240).fill(0xffffff);
    this.renderer().render({ container: g, target: this.coverage, clear: false });
    g.destroy();
    this.redrawCut();
  }

  /** Add a topping on top of what's there. Cheese after an egg wraps the yolk. */
  addTopping(t: Topping): void {
    this.look = { ...this.look, toppings: [...(this.look.toppings ?? []), t] };
    this.buildToppings(this.stack);
    this.melt = t.kind === 'cheese' ? 0 : this.look.melt!;
  }

  get melt(): number {
    return this.look.melt!;
  }
  /** Cheese from a fresh slice (0) to melted over the toast and any egg (1). */
  set melt(m: number) {
    this.look.melt = m;
    {
      const c = this.stack.cheese;
      if (!c) return;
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
    this.redrawCut();
  }

  /** Cut the toast (or put it back whole with null). The halves stay together until `open` rises. */
  setCut(cut: Cut | null): void {
    if (cut) this.look.cut = cut;
    else delete this.look.cut;
    if (this.cutView) {
      this.cutView.halves.forEach((h) => h.root.destroy({ children: true }));
      this.cutView.shadow.destroy();
      this.cutView.texture.destroy(true);
      this.cutView.silhouette.destroy(true);
      this.cutView = null;
    }
    this.stack.root.visible = !cut;
    if (cut) {
      const make = (): RenderTexture => RenderTexture.create({ width: BOX, height: BOX, resolution: 2 * this.renderer().resolution });
      // the dish, and the dish without the slice's own soft shadow: the face and the extra shadow use that one
      const texture = make();
      const silhouette = make();
      const halves = CUTS[cut].poly.map((poly) => {
        const masked = (tint?: number, alpha = 1): Container => {
          const c = new Container();
          const sp = c.addChild(new Sprite(tint === undefined ? texture : silhouette));
          sp.position.set(MIN, MIN);
          if (tint !== undefined) sp.tint = tint;
          sp.alpha = alpha;
          c.mask = c.addChild(new Graphics().poly(poly).fill(0xffffff));
          return c;
        };
        const root = new Container();
        // the face is also clipped to the whole slice's silhouette where it was before the nudge,
        // so it can show past the cut line but never past the crust
        const clip = root.addChild(new Container());
        const face = clip.addChild(masked(CRUMB));
        const outline = clip.addChild(new Sprite(silhouette));
        outline.position.set(MIN, MIN);
        clip.mask = outline;
        root.addChild(masked());
        this.addChild(root);
        return { root, face };
      });
      // one shadow for the whole slice, unsplit, under both halves: the gap below the toast stays shaded
      const shadow = this.addChildAt(new Sprite(silhouette), 0);
      shadow.tint = 0x6b3a1a;
      this.cutView = { texture, silhouette, shadow, halves };
      this.redrawCut();
    }
    this.open = this.openAmount;
  }

  // Render the finished stack into the cut's texture; the halves show it.
  private redrawCut(): void {
    if (!this.cutView) return;
    const root = this.stack.root;
    const transform = new Matrix().translate(-MIN, -MIN);
    root.visible = true;
    this.renderer().render({ container: root, target: this.cutView.texture, clear: true, transform });
    this.stack.side.visible = false;
    this.renderer().render({ container: root, target: this.cutView.silhouette, clear: true, transform });
    this.stack.side.visible = true;
    root.visible = false;
  }

  get open(): number {
    return this.openAmount;
  }
  /** 0 halves together, 1 apart: each moved and turned away, its crumb face and shadow showing. */
  set open(o: number) {
    this.openAmount = o;
    const cut = this.look.cut;
    if (!cut || !this.cutView) return;
    this.cutView.shadow.position.set(MIN + 1.2 * o, MIN + 2.4 * o);
    this.cutView.shadow.alpha = 0.22 * o;
    this.cutView.halves.forEach((h, i) => {
      const [nx, ny] = CUTS[cut].n[i]!;
      const [cx, cy] = CUTS[cut].centre[i]!;
      h.root.pivot.set(cx, cy);
      h.root.position.set(cx - nx * MOVE * o, cy - ny * MOVE * o);
      h.root.rotation = (i === 0 ? -1 : 1) * TURN * o;
      h.face.position.set(nx * FACE * o, ny * FACE * o);
      h.face.visible = o > 0;

    });
  }

  private renderer(): Renderer {
    return this.art.renderer;
  }

  override destroy(): void {
    this.coverage.destroy(true);
    this.dabs.destroy({ children: true });
    super.destroy({ children: true });
  }
}
