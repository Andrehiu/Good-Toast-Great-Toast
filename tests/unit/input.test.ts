import { beforeEach, expect, test, vi } from 'vitest';
import { newDay, tickDay } from '../../src/game/day';
import * as kitchen from '../../src/game/kitchen';
import { newPlate } from '../../src/game/plate';
import { newProgress } from '../../src/game/shop';
import { bindInput } from '../../src/ui/input';
import { ui } from '../../src/ui/state';

// Real input code and game rules; the screen around them is a map of boxes.
type Box = { x: number; y: number; width: number; height: number };
const screen = vi.hoisted(() => ({ boxes: new Map<string, { x: number; y: number; width: number; height: number }>(), float: vi.fn(), ghost: vi.fn() }));
const inside = (b: Box, x: number, y: number): boolean => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;

vi.mock('../../src/ui/state', async (original) => {
  const el = { style: {}, addEventListener: () => undefined };
  return { ...(await original<typeof import('../../src/ui/state')>()), $: () => el, popupOpen: () => false };
});
vi.mock('../../src/ui/stage', () => {
  const where = (n: string): Box | null => screen.boxes.get(n) ?? null;
  const hit = (names: string[], x: number, y: number): string | null => names.find((n) => { const b = where(n); return !!b && inside(b, x, y); }) ?? null;
  return {
    where, hit,
    names: (prefix: string) => [...screen.boxes.keys()].filter((n) => n.startsWith(prefix)),
    dropAt: (_kind: string, x: number, y: number) => {
      const c = hit(['cust0', 'cust1'], x, y);
      return c && ui.day!.customers[Number(c.slice(-1))]?.state === 'waiting' ? c : null;
    },
  };
});
vi.mock('../../src/ui/views', () => ({
  openTrash: vi.fn(), cutFx: vi.fn(), drawHot: vi.fn(), moveGhost: vi.fn(), settleGhost: vi.fn(),
  ghostFor: screen.ghost, plateView: () => undefined, brushRadius: () => 0.21,
}));
vi.mock('../../src/ui/hatch', () => ({ hatchCustomer: (i: number) => ui.day!.customers[i] ?? null, highlightCustomer: vi.fn() }));
vi.mock('../../src/ui/render', () => ({ float: screen.float, renderCounter: vi.fn(), renderHud: vi.fn(), renderTools: vi.fn() }));
vi.mock('../../src/ui/screens', () => ({ openBook: vi.fn(), openReviews: vi.fn(), openTicket: vi.fn() }));
vi.mock('../../src/ui/sound', () => ({ sfx: vi.fn(), isMuted: () => true, Loop: class { set(): void {} } }));
vi.mock('../../src/art/pixi/fx', () => ({ EASE: {}, reducedMotion: () => true, tween: vi.fn() }));

const listeners = new Map<string, (e: unknown) => void>();
vi.stubGlobal('addEventListener', (type: string, fn: (e: unknown) => void) => void listeners.set(type, fn));
vi.stubGlobal('document', { addEventListener: () => undefined, hidden: false });
vi.stubGlobal('matchMedia', () => ({ matches: false }));
vi.stubGlobal('Element', class {});
vi.stubGlobal('innerHeight', 390);
bindInput();

const send = (type: string, x: number, y: number, t = 0): void => listeners.get(type)!({
  clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0, pointerType: 'touch', timeStamp: t,
  target: { closest: () => null },
});
const drag = (from: [number, number], to: [number, number]): void => {
  send('pointerdown', ...from);
  send('pointermove', ...to);
  send('pointerup', ...to, 400);
};

beforeEach(() => {
  screen.boxes.clear();
  screen.float.mockClear();
  screen.ghost.mockReset().mockReturnValue({ rotation: 0, destroyed: false });
  ui.progress = { ...newProgress(), day: 4 };
  const day = (ui.day = newDay(ui.progress, { seed: 3 }));
  ui.tool = null;
  tickDay(day, ui.progress, 1.1);
  day.customer!.items = [
    { recipe: 'butter', level: 0, cut: 'rect', done: false },
    { recipe: 'jam', level: 0, cut: 'rect', done: false },
  ];
  day.slots[0] = newPlate(0);
  // A plate with its toast inside, and the customer up at the hatch.
  screen.boxes.set('plate0', { x: 100, y: 250, width: 130, height: 90 });
  screen.boxes.set('slot0', { x: 100, y: 250, width: 130, height: 90 });
  screen.boxes.set('slice0', { x: 135, y: 262, width: 60, height: 60 });
  screen.boxes.set('cust0', { x: 10, y: 40, width: 400, height: 80 });
});
const TOAST: [number, number] = [165, 290];
const CUSTOMER: [number, number] = [200, 80];

test('a cut toast can be picked up and served while a spread or the knife is in hand', () => {
  for (const tool of [{ kind: 'spread', name: 'jam' }, { kind: 'knife' }, { kind: 'top', name: 'cheese' }] as const) {
    const day = ui.day!;
    day.customer!.items.forEach((it) => (it.done = false));
    day.customer!.state = 'waiting';
    day.customer!.since = day.t;
    day.slots[0] = { ...newPlate(0), cut: 'rect' };
    ui.tool = tool;
    const plates = day.ledger.plates;
    drag(TOAST, CUSTOMER);
    expect(day.ledger.plates, tool.kind).toBe(plates + 1);
    expect(day.slots[0], tool.kind).toBeNull();
    expect(ui.tool, tool.kind).toEqual(tool);
  }
});

test('spreading may start just outside the toast; the rim of the plate still drags it', () => {
  ui.tool = { kind: 'spread', name: 'butter' };
  drag([130, 290], TOAST); // 5 px left of the toast
  expect(ui.day!.slots[0]!.spreads[0]!.cells.length).toBeGreaterThan(0);
  expect(screen.ghost).not.toHaveBeenCalled();
  drag([108, 290], [109, 291]); // 27 px out, on the rim
  expect(screen.ghost).toHaveBeenCalledWith('plate', ui.day!.slots[0]);
});

test('the first toast of two says what is left; the last one shows the pay', () => {
  const day = ui.day!;
  kitchen.reply(day, 'ok');
  drag(TOAST, CUSTOMER);
  expect(day.ledger.plates).toBe(1);
  expect(screen.float.mock.lastCall![2]).toMatch(/ · 1 more to go$/);
  day.slots[0] = newPlate(0);
  drag(TOAST, CUSTOMER);
  expect(day.ledger.plates).toBe(2);
  expect(screen.float.mock.lastCall![2]).toMatch(/ \+\$\d+\.\d\d$/);
  expect(screen.float.mock.calls.some((c) => String(c[2]).includes('$0.00'))).toBe(false);
});

test('a plate for a customer whose order is not accepted yet says to accept it', () => {
  drag(TOAST, CUSTOMER);
  expect(ui.day!.slots[0]).not.toBeNull();
  expect(screen.float.mock.lastCall![2]).toBe('Accept the order first');
});
