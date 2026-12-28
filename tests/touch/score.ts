// Turns a touch recording into a score per move: how often it works first time, how it fails, and how soon it shows.
import type { TouchGesture, TouchRecording } from '../../src/ui/touchLog';

/** Tries at the same move within this long of each other count as one attempt to do one thing. */
export const RETRY_MS = 6000;

export interface MoveScore {
  move: string;
  /** Things the player set out to do, and how many worked with the first touch. */
  wanted: number;
  first: number;
  refused: number;
  cancelled: number;
  /** Failed without a word: the player gets no clue. */
  silent: number;
  /** ms from touch to the first changed frame: middle and slow end (95 of 100 are faster). */
  show: number | null;
  showSlow: number | null;
  /** Longest frame gap with the finger down, and how many touches had a gap over 34 ms (a dropped frame or worse). */
  gap: number;
  hitches: number;
  /** For refused drops that were then done right: how far outside the target the finger let go, in px. */
  missBy: number[];
}

const DRAGS: Record<string, string> = { 'drag:bread': 'carry bread', 'drag:egg': 'carry egg', 'drag:toast': 'carry toast', 'drag:plate': 'carry plate', 'drag:panegg': 'carry fried egg' };

/** The move a player would say they made, or null for touches that are not part of cooking. */
export function moveOf(g: TouchGesture): string | null {
  if (g.did in DRAGS) {
    // A quick press on the bread or the eggs sends one off by itself.
    const [, x, y] = g.path[0]!, [, x2, y2] = g.path[g.path.length - 1]!;
    if ((g.did === 'drag:bread' || g.did === 'drag:egg') && Math.hypot(x2 - x, y2 - y) <= 8) return g.did === 'drag:bread' ? 'tap bread' : 'tap egg';
    return DRAGS[g.did]!;
  }
  if (g.did === 'rub') return 'spread';
  if (g.did === 'grate' || g.did === 'lever' || g.did === 'cut') return g.did;
  if (g.did === 'none') return 'second finger';
  const from = g.from ?? '';
  if (from.startsWith('dial')) return 'dial';
  if (from.startsWith('tub:') || from === 'knife') return 'pick tool';
  if (from.startsWith('slice') && g.did === 'tap') return g.tool?.kind === 'spread' && g.tool.name === 'avocado' ? 'smash' : null;
  return from === 'reply' ? 'reply' : null;
}

const worked = (g: TouchGesture): boolean => g.out === 'ok';

/** Tries that belong together: the same move again after one that did not finish the job. */
export function attempts(gestures: readonly TouchGesture[]): TouchGesture[][] {
  const open = new Map<string, TouchGesture[]>();
  const all: TouchGesture[][] = [];
  for (const g of gestures) {
    const move = moveOf(g);
    if (!move) continue;
    const tries = open.get(move);
    const last = tries?.[tries.length - 1];
    if (tries && last && !worked(last) && g.t - last.t <= RETRY_MS) tries.push(g);
    else {
      const fresh = [g];
      open.set(move, fresh);
      all.push(fresh);
    }
  }
  return all;
}

const share = (list: readonly number[], at: number): number | null => {
  const sorted = list.slice().sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * at))] ?? null;
};

export function score(rec: TouchRecording): MoveScore[] {
  const out = new Map<string, MoveScore>();
  const shows = new Map<string, number[]>();
  for (const tries of attempts(rec.gestures)) {
    const move = moveOf(tries[0]!)!;
    const s = out.get(move) ?? { move, wanted: 0, first: 0, refused: 0, cancelled: 0, silent: 0, show: null, showSlow: null, gap: 0, hitches: 0, missBy: [] };
    out.set(move, s);
    s.wanted++;
    if (worked(tries[0]!)) s.first++;
    const done = tries[tries.length - 1]!;
    for (const g of tries) {
      if (g.out === 'refused') s.refused++;
      if (g.out === 'cancelled') s.cancelled++;
      if (g.out === 'nothing' || g.out === 'ignored') s.silent++;
      if (g.show !== null) shows.set(move, [...(shows.get(move) ?? []), g.show]);
      s.gap = Math.max(s.gap, g.gap);
      if (g.gap > 34) s.hitches++;
      const layout = rec.layouts.filter((l) => l.t <= g.t).pop() ?? rec.layouts[0];
      // The finger lifts on a plate or a slice by then; what it aimed for is the spot underneath.
      const spot = done.to?.replace(/^(slice|plate)/, 'slot').replace(/^toast(\d)/, 'toaster$1').replace('panegg', 'pan');
      const target = spot?.startsWith('cust') ? layout?.seats[Number(spot.slice(-1))] : spot ? layout?.boxes[spot] : undefined;
      if (move.startsWith('carry') && worked(done) && g.out === 'refused' && target) {
        const [, x, y] = g.path[g.path.length - 1]!;
        s.missBy.push(Math.round(Math.hypot(Math.max(target.x - x, 0, x - target.x - target.width), Math.max(target.y - y, 0, y - target.y - target.height))));
      }
    }
  }
  for (const [move, list] of shows) Object.assign(out.get(move)!, { show: share(list, .5), showSlow: share(list, .95) });
  // Most first tries lost comes first: that is what the thumb feels.
  return [...out.values()].sort((a, b) => (b.wanted - b.first) - (a.wanted - a.first) || a.first / a.wanted - b.first / b.wanted);
}

export function table(rec: TouchRecording): string {
  const ms = (n: number | null): string => (n === null ? '-' : `${Math.round(n)}`);
  const rows = [['move', 'tries', 'first try', 'refused', 'cancelled', 'silent', 'shows after ms', 'slowest 5%', 'worst gap ms', 'hitches', 'missed by px'],
    ...score(rec).map((s) => [s.move, `${s.wanted}`, `${Math.round((100 * s.first) / s.wanted)}%`, `${s.refused}`, `${s.cancelled}`, `${s.silent}`, ms(s.show), ms(s.showSlow), ms(s.gap), `${s.hitches}`, s.missBy.join(' ') || '-'])];
  const wide = rows[0]!.map((_, i) => Math.max(...rows.map((r) => r[i]!.length)));
  const { frames } = rec;
  return rows.map((r) => r.map((c, i) => c.padEnd(wide[i]!)).join('  ').trimEnd()).join('\n') +
    `\nframes: ${frames.count}, typical ${ms(frames.typical)} ms, p95 ${ms(frames.p95)} ms, worst ${ms(frames.worst)} ms${rec.dropped ? `; ${rec.dropped} touches left out, recording full` : ''}`;
}

/** The recording as text back into data. Fails with a reason rather than scoring half a file. */
export function read(text: string): TouchRecording {
  const rec = JSON.parse(text) as TouchRecording;
  if (rec.v !== 1 || !Array.isArray(rec.gestures) || !rec.layouts?.length) throw new Error('not a Good Toast touch recording (version 1)');
  return rec;
}
