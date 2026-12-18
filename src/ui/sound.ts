// Sound: the art kit's player (src/art/sfx.ts) plus a mute switch that is remembered on this device.
import { play, preload, setMuted, unlockAudio as unlock, type PlayOptions, type Playing, type SoundName } from '../art/sfx';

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

/** A sound that loops while something is going on: the sizzle while an egg fries, the scrape while a spread is rubbed. */
export class Loop {
  private on: Playing | null = null;
  constructor(private readonly name: SoundName, private readonly volume: number) {}
  set(active: boolean): void {
    if (active && !this.on) this.on = play(this.name, { loop: true, volume: this.volume, jitter: 0 });
    else if (!active && this.on) {
      this.on.stop(250);
      this.on = null;
    }
  }
}
