// Game sounds use a small WebAudio player for recordings and cues synthesised in memory.
// Recordings live in public/audio/ and are made by build-sounds.mjs.

export const SOUND_NAMES = ['crunch', 'scrape', 'crack', 'sizzle', 'lever', 'pop', 'clink', 'plop', 'chirp', 'coin', 'ding', 'tick', 'button'] as const;
/** The café bed is long (30 s), so it is not in SOUND_NAMES: it loads when it first plays, not at unlock. */
type RecordedSound = (typeof SOUND_NAMES)[number] | 'ambience';
type Voice = readonly [start: number, length: number, from: number, to: number, level: number, noise?: boolean];
const SYNTH = {
  bin: [[0, .14, 900, 260, .13, true], [.09, .17, 145, 65, .44]],
  refuse: [[0, .13, 305, 230, .24], [.065, .12, 228, 190, .13]],
  summary: [[0, .25, 523, 523, .23], [.11, .25, 659, 659, .23], [.22, .39, 784, 784, .22], [.33, .29, 1047, 1047, .13]],
  warn1: [[0, .06, 800, 900, .16]],
  warn2: [[0, .06, 1000, 1100, .17]],
  warn3: [[0, .07, 1250, 1400, .18]],
  page: [[0, .09, 1250, 3600, .19, true], [.055, .13, 2400, 620, .24, true]],
} satisfies Record<string, readonly Voice[]>;
export type SoundName = RecordedSound | keyof typeof SYNTH;

const base = `${import.meta.env.BASE_URL}audio/`;
/** Both encodings of a sound: Vorbis for most browsers, AAC for iOS Safari. */
export const soundUrls = (name: RecordedSound): { ogg: string; m4a: string } => ({ ogg: `${base}${name}.ogg`, m4a: `${base}${name}.m4a` });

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
/** Effects loudness 0 to 1, set from the settings screen. */
let level = 1;
const buffers = new Map<SoundName, Promise<AudioBuffer | null>>();

/** Call from a user gesture (tap, click): browsers keep audio locked until one happens. */
export function unlockAudio(): void {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    master.gain.value = muted ? 0 : level;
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
  if (ctx && master) master.gain.setTargetAtTime(on ? 0 : level, ctx.currentTime, 0.02);
}

export function setLevel(v: number): void {
  level = Math.min(1, Math.max(0, v));
  if (ctx && master && !muted) master.gain.setTargetAtTime(level, ctx.currentTime, 0.02);
}

/** Build the short cues locally so they need no audio downloads. */
function synthesise(context: AudioContext, voices: readonly Voice[]): AudioBuffer {
  const rate = 8000;
  const end = Math.max(...voices.map(([start, length]) => start + length));
  const buffer = context.createBuffer(1, Math.ceil(end * rate), rate);
  const samples = buffer.getChannelData(0);
  for (const [start, length, from, to, level, noise] of voices) {
    const offset = Math.floor(start * rate);
    const count = Math.floor(length * rate);
    let phase = 0;
    let filtered = 0;
    for (let i = 0; i < count; i++) {
      const progress = i / count;
      const frequency = from + (to - from) * progress;
      const step = 2 * Math.PI * frequency / rate;
      phase += step;
      if (noise) filtered += (1 - Math.exp(-step)) * (Math.random() * 2 - 1 - filtered);
      const envelope = Math.min(1, i / (rate * .012)) * (1 - progress) ** 2;
      const index = offset + i;
      samples[index] = samples[index]! + (noise ? filtered : Math.sin(phase)) * level * envelope;
    }
  }
  return buffer;
}

function isSynth(name: SoundName): name is keyof typeof SYNTH {
  return Object.hasOwn(SYNTH, name);
}

function load(name: SoundName): Promise<AudioBuffer | null> {
  let p = buffers.get(name);
  if (!p) {
    const c = ctx!;
    if (isSynth(name)) {
      p = Promise.resolve(synthesise(c, SYNTH[name]));
    } else {
      const ogg = new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== '';
      const urls = soundUrls(name);
      p = fetch(ogg ? urls.ogg : urls.m4a)
        .then((r) => r.arrayBuffer())
        .then((b) => c.decodeAudioData(b))
        .catch(() => null); // a missing or undecodable sound stays silent rather than breaking the game
    }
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
