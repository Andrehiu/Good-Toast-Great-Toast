// Game sounds: a typed map from sound name to its files, and a small WebAudio player.
// Files live in public/audio/ (made by build-sounds.mjs). The only requests are for those files.

export const SOUND_NAMES = ['crunch', 'scrape', 'crack', 'sizzle', 'lever', 'pop', 'clink', 'plop', 'chirp', 'coin', 'ding', 'tick', 'button'] as const;
export type SoundName = (typeof SOUND_NAMES)[number];

const base = `${import.meta.env.BASE_URL}audio/`;
/** Both encodings of a sound: Vorbis for most browsers, AAC for iOS Safari. */
export const soundUrls = (name: SoundName): { ogg: string; m4a: string } => ({ ogg: `${base}${name}.ogg`, m4a: `${base}${name}.m4a` });

export interface PlayOptions {
  /** 0 to 1. Default 1. */
  volume?: number;
  /** Playback rate; 1 is as recorded. Default 1. */
  pitch?: number;
  /** Random pitch spread in semitones, either way, so repeats don't sound identical. Default 0.6. */
  jitter?: number;
  loop?: boolean;
}
export interface Playing {
  stop(fadeMs?: number): void;
  /** Ramp the volume, e.g. a sizzle getting louder as the egg browns. */
  setVolume(volume: number, rampMs?: number): void;
  setPitch(pitch: number, rampMs?: number): void;
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
const buffers = new Map<SoundName, Promise<AudioBuffer | null>>();

/** Call from a user gesture (tap, click): browsers keep audio locked until one happens. */
export function unlockAudio(): void {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    master.gain.value = muted ? 0 : 1;
  }
  void resumeAudio();
}

/** Resume an existing context. Safari also reports `interrupted` after an OS interruption. */
export async function resumeAudio(): Promise<boolean> {
  const context = ctx;
  const state: string | undefined = context?.state;
  if (!context || (state !== 'suspended' && state !== 'interrupted')) return false;
  try {
    await context.resume();
    return context.state === 'running';
  } catch {
    // A browser can require another gesture after an interruption.
    return false;
  }
}

export function setMuted(on: boolean): void {
  muted = on;
  if (ctx && master) master.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.02);
}

function load(name: SoundName): Promise<AudioBuffer | null> {
  let p = buffers.get(name);
  if (!p) {
    const c = ctx!;
    const ogg = new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== '';
    const urls = soundUrls(name);
    p = fetch(ogg ? urls.ogg : urls.m4a)
      .then((r) => r.arrayBuffer())
      .then((b) => c.decodeAudioData(b))
      .catch(() => null); // a missing or undecodable sound stays silent rather than breaking the game
    buffers.set(name, p);
  }
  return p;
}

/** Fetch and decode sounds ahead of time, after unlockAudio(). */
export function preload(names: readonly SoundName[] = SOUND_NAMES): Promise<unknown> {
  if (!ctx) return Promise.resolve();
  return Promise.all(names.map(load));
}

const SILENT: Playing = { stop() {}, setVolume() {}, setPitch() {} };

export function play(name: SoundName, opts: PlayOptions = {}): Playing {
  if (!ctx || !master) return SILENT;
  const c = ctx, out = master;
  const gain = c.createGain();
  gain.gain.value = opts.volume ?? 1;
  gain.connect(out);
  const rate = (opts.pitch ?? 1) * 2 ** (((Math.random() * 2 - 1) * (opts.jitter ?? 0.6)) / 12);
  let src: AudioBufferSourceNode | null = null;
  let stopped = false;
  void load(name).then((b) => {
    if (!b || stopped) return;
    src = c.createBufferSource();
    src.buffer = b;
    src.loop = opts.loop ?? false;
    src.playbackRate.value = rate;
    src.connect(gain);
    src.start();
  });
  return {
    stop(fadeMs = 60) {
      stopped = true;
      if (fadeMs === 0) {
        gain.disconnect();
        src?.stop();
      } else {
        gain.gain.setTargetAtTime(0, c.currentTime, fadeMs / 3000);
        src?.stop(c.currentTime + fadeMs / 1000 + 0.05);
      }
    },
    setVolume(v, rampMs = 200) {
      gain.gain.setTargetAtTime(v, c.currentTime, rampMs / 3000);
    },
    setPitch(p, rampMs = 200) {
      src?.playbackRate.setTargetAtTime(p, c.currentTime, rampMs / 3000);
    },
  };
}
