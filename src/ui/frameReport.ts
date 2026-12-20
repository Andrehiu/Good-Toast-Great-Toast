import type { Day } from '../game/types';

// Opt in on the test phone with ?qa or #qa. No storage, upload or live overlay.
// Use real wall time because game simulation caps a tick at 100 ms.
export class FrameReport {
  private day?: Day;
  private previous = 0;
  private gaps: number[] = [];
  private first = 0;
  private worst = 0;

  sample(day: Day | null, paused: boolean, now = performance.now()): void {
    if (!day || paused || day.over) {
      this.previous = 0;
      return;
    }
    if (this.day !== day) {
      this.day = day;
      this.previous = 0;
      this.gaps = [];
      this.first = this.worst = 0;
    }
    if (this.previous) {
      const gap = now - this.previous;
      this.gaps.push(gap);
      this.worst = Math.max(this.worst, gap);
      if (!day.ledger.plates) this.first = this.worst;
    }
    this.previous = now;
  }

  summary(): string {
    if (!this.gaps.length) return 'No frame samples';
    const sorted = this.gaps.slice().sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * .95)]!;
    return `Frames · ${sorted.length} gaps · p95 ${p95.toFixed(1)} ms · worst ${this.worst.toFixed(1)} ms · before first serve ${this.first.toFixed(1)} ms`;
  }
}

export const frameReport = typeof location !== 'undefined' &&
  (new URLSearchParams(location.search).has('qa') || location.hash === '#qa') ? new FrameReport() : null;
