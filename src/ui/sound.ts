// Sound: the art kit's player (src/art/sfx.ts) plus a mute switch that is remembered on this device.
import { play, preload, resumeAudio, setMuted, unlockAudio as unlock, type PlayOptions, type Playing, type SoundName } from '../art/sfx';

const KEY = 'gtgt.muted';
let muted = false;
try {
  muted = localStorage.getItem(KEY) === '1';
} catch {
  /* storage is optional */
}
setMuted(muted);

export const isMuted = (): boolean => muted;

export function toggleMute(): boolean {
  muted = !muted;
  setMuted(muted);
  try {
    localStorage.setItem(KEY, muted ? '1' : '0');
  } catch {
    /* storage is optional */
  }
  return muted;
}

/** Call from a tap. Browsers keep audio locked until one happens. */
export function unlockAudio(): void {
  unlock();
  void preload();
}

export const sfx = (name: SoundName, opts?: PlayOptions): Playing => play(name, opts);

const activeLoops = new Set<Loop>();
let resumeCount = 0;

async function recoverAudio(): Promise<void> {
  const count = resumeCount;
  // Try again on a gesture even if a visibility-triggered resume is still pending.
  if (await resumeAudio() && count === resumeCount) {
    resumeCount++;
    for (const loop of activeLoops) loop.restart();
  }
}

window.addEventListener('pointerdown', recoverAudio, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void recoverAudio();
});

/** A sound that loops while something is going on: the sizzle while an egg fries, the scrape while a spread is rubbed. */
export class Loop {
  private on: Playing | null = null;
  constructor(private readonly name: SoundName, private volume: number) {}
  /** Change the loudness; eases in while the loop is playing and sticks for restarts. */
  setVolume(volume: number): void {
    if (volume === this.volume) return;
    this.volume = volume;
    this.on?.setVolume(volume, 120);
  }

  set(active: boolean): void {
    if (active && !this.on) {
      activeLoops.add(this);
      this.restart();
    } else if (!active && this.on) {
      this.on.stop(250);
      this.on = null;
      activeLoops.delete(this);
    }
  }

  restart(): void {
    this.on?.stop(0);
    this.on = play(this.name, { loop: true, volume: this.volume, jitter: 0 });
  }
}
