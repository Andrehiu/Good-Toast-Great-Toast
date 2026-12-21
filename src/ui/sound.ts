// Sound: the art kit's player (src/art/sfx.ts) plus a mute switch that is remembered on this device.
import { play, preload, resumeAudio, setLevel, setMuted, unlockAudio as unlock, type PlayOptions, type Playing, type SoundName } from '../art/sfx';

const KEY = 'gtgt.muted';
let muted = false;
try {
  muted = localStorage.getItem(KEY) === '1';
} catch {
  /* storage is optional */
}
setMuted(muted);

const LEVEL_KEY = 'gtgt.effects';
let effects = 1;
try {
  const saved = localStorage.getItem(LEVEL_KEY);
  if (saved !== null && saved !== '' && Number.isFinite(Number(saved))) effects = Math.min(1, Math.max(0, Number(saved)));
} catch {
  /* storage is optional */
}
setLevel(effects);

export const getEffectsLevel = (): number => effects;

/** Effects volume 0 to 1, remembered on this device. The mute button still silences everything. */
export function setEffectsLevel(v: number): void {
  effects = Math.min(1, Math.max(0, v));
  setLevel(effects);
  try {
    localStorage.setItem(LEVEL_KEY, String(effects));
  } catch {
    /* storage is optional */
  }
}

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

const AMBIENCE_VOLUME = 0.12;
const AMBIENCE_DUCKED = 0.03;
const bed = new Loop('ambience', AMBIENCE_VOLUME);
let duckTimer: ReturnType<typeof setTimeout> | undefined;

/** The quiet café bed under the kitchen. It follows the master mute and effects level like every other sound. */
export const ambience = {
  set: (on: boolean): void => bed.set(on),
  /** Dip the bed under a ding, then bring it back. */
  duck(ms = 1100): void {
    bed.setVolume(AMBIENCE_DUCKED);
    clearTimeout(duckTimer);
    duckTimer = setTimeout(() => bed.setVolume(AMBIENCE_VOLUME), ms);
  },
};
