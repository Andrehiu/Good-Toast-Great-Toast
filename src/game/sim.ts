// A repeatable starter-menu playthrough. Only the game advances clocks and changes dishes.
import { newDay, patience, tickDay } from './day';
import * as kitchen from './kitchen';
import type { Day, Grade, Progress } from './types';

export const seeds = [17, 43, 101, 271, 997];
const reaction = 0.25;
const drag = 1;

export function peakLoad(due: number[]): number {
  let first = 0, peak = 0;
  for (const [i, time] of due.entries()) {
    while (time - due[first]! >= 5) first++;
    peak = Math.max(peak, i - first + 1);
  }
  return peak;
}

function play(day: Day, progress: Progress) {
  const actions: { start: number; end: number }[] = [];
  const grades: Record<Grade, number> = { Perfect: 0, Good: 0, Okay: 0, Off: 0, Burnt: 0 };
  let idle = 0, streak = 0, longest = 0, since = 0, late = 0;
  let hard = day.seed % 2;
  const due: number[] = [];
  const ready = new Set<string>();

  function wait() {
    tickDay(day, progress, reaction);
    idle += reaction;
    streak += reaction;
    if (streak > longest) {
      longest = streak;
      since = day.t - streak;
    }
  }

  // Keep cooking during each action. Record newly available work even while hands are busy.
  function act(duration: number, finish: () => unknown, observe?: () => void) {
    streak = 0;
    const start = day.t;
    const end = start + reaction + duration;
    if (!observe) due.push(start);
    while (day.t < end && !day.over) {
      tickDay(day, progress, reaction);
      observe?.();
    }
    if (day.over) return;
    if (!finish()) throw new Error('Action rejected at ' + day.t);
    actions.push({ start, end });
  }

  while (!day.over) {
    if (day.t > day.length + 300) throw new Error('Day did not close');
    const customer = day.customer;
    if (!customer || customer.state === 'leaving') {
      wait();
      continue;
    }
    act(3, () => true);
    if (day.over || !day.customer) continue;
    if (day.plan.riddle >= 2 && hard++ % 2 === 0) act(0, () => kitchen.reply(day, 'huh'));
    act(0, () => kitchen.reply(day, 'ok'));
    if (day.over) break;

    const jobs = customer.items.map((item, slot) => ({ item, slot, toaster: -1, sent: false }));
    let eggSlot = -1;
    ready.clear();
    function available() {
      const tasks: { key: string; duration: number; finish: () => unknown }[] = [];
      function offer(key: string, duration: number, finish: () => unknown) {
        if (!ready.has(key)) {
          ready.add(key);
          due.push(day.t);
        }
        tasks.push({ key, duration, finish });
      }
      // Prefer retrieving cooked food, then fill the shared toaster before pulling its lever.
      for (const { toaster, slot } of jobs) {
        if (toaster >= 0 && day.toasters[toaster]!.poppedAt !== null && !day.slots[slot]) {
          offer('pop' + slot, drag, () => {
            jobs[slot]!.toaster = -1;
            return kitchen.toastToPlate(day, toaster, slot);
          });
        }
      }
      if (eggSlot >= 0 && day.slots[eggSlot] && (day.pans[0]!.egg ?? 0) >= 7) {
        offer('egg' + eggSlot, drag, () => {
          const taken = kitchen.panEggToPlate(day, 0, eggSlot);
          eggSlot = -1;
          return taken;
        });
      }
      let panFree = eggSlot < 0;
      const free = day.toasters.flatMap((t, i) => t.bread === null ? [i] : []);
      for (const job of jobs) {
        const { item, slot, toaster } = job;
        if (job.sent || day.slots[slot] || !item.level) continue;
        if (toaster < 0) {
          const i = free.shift();
          if (i !== undefined) offer('load' + slot, drag, () => {
            job.toaster = i;
            return kitchen.breadToToaster(day, i);
          });
        } else {
          const t = day.toasters[toaster]!;
          if (t.on || t.poppedAt !== null) continue;
          if (t.dial !== item.level) offer('dial' + slot, 0, () => kitchen.turnDial(day, toaster));
          else if (jobs.every(j => !j.item.level || j.toaster >= 0 || j.sent || day.slots[j.slot])) offer('lever' + slot, drag, () => kitchen.pullLeverDown(day, toaster));
        }
      }
      for (const job of jobs) {
        const { item, slot, toaster } = job;
        if (job.sent) continue;
        const plate = day.slots[slot];
        const kind = item.recipe;
        if (kind === 'sunny' && panFree && plate?.egg == null &&
            (plate || (toaster >= 0 && day.toasters[toaster]!.on))) {
          panFree = false;
          offer('pan' + slot, drag, () => {
            eggSlot = slot;
            return kitchen.eggToPan(day, 0);
          });
        }
        if (!plate) {
          if (!item.level) offer('soft' + slot, drag, () => kitchen.breadToPlate(day, slot));
          continue;
        }
        if (kind === 'sunny' && plate.egg === null) continue;
        if ((kind === 'butter' || kind === 'jam') && !plate.spreads.length) {
          offer('spread' + slot, 2, () => {
            const layer = kitchen.beginSpread(day, slot, kind);
            if (!layer) return false;
            for (const y of [0.1, 0.3, 0.5, 0.7, 0.9]) kitchen.rub(layer, [0, y], [1, y], 0.14);
            return true;
          });
        } else if (!plate.cut) {
          offer('cut' + slot, drag, () => kitchen.cut(day, slot, 1, item.cut === 'tri' ? 1 : 0));
        } else {
          offer('tray' + slot, drag, () => job.sent = kitchen.sendUp(day, slot));
        }
      }
      return tasks;
    }
    while (jobs.some(job => !job.sent)) {
      if (day.t > day.length + 300) throw new Error('Kitchen stalled');
      const next = available()[0];
      if (!next) wait();
      else {
        act(next.duration, next.finish, available);
        ready.delete(next.key);
      }
    }
    while (day.tray.length) {
      act(drag, () => {
        if (patience(day) < 0.5) late++;
        const served = kitchen.serve(day, 0);
        if (!served) return false;
        grades[served.grade]++;
        return true;
      });
    }
  }
  return {
    day: day.number, seed: day.seed, orders: day.ledger.served, plates: day.ledger.plates,
    grades, coins: day.result!.profit, idlePct: 100 * idle / day.t, peak: peakLoad(due),
    longest, since, burnt: grades.Burnt, late, actions, summary: day.result,
  };
}

export function simulate(seed: number) {
  const progress: Progress = { version: 1, day: 0, bank: 0, owned: [], regulars: [], reviews: [] };
  return Array.from({ length: 10 }, (_, i) => play(newDay(progress, { seed: seed + i }), progress));
}

// Keep the timestamp paired with the run that has the median longest wait.
export function reportRows() {
  const runs = seeds.map(simulate);
  return runs[0]!.map((_, i) => {
    const samples = runs.map(run => run[i]!);
    const median = (value: (d: typeof samples[number]) => number) =>
      samples.map(value).sort((a, b) => a - b)[2]!;
    const wait = samples.sort((a, b) => a.longest - b.longest)[2]!;
    const mix = (['Perfect', 'Good', 'Okay'] as const)
      .map(g => median(d => 100 * d.grades[g] / d.plates).toFixed(1)).join(' / ');
    return [i + 1, median(d => d.orders), mix, median(d => d.coins).toFixed(2),
      median(d => d.idlePct).toFixed(1), median(d => d.peak),
      wait.longest + ' at ' + wait.since, median(d => d.burnt), median(d => d.late)].join(' | ');
  });
}
