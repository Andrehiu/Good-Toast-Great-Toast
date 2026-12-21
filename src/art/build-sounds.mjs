// Synthesises every game sound and writes public/audio/<name>.ogg (Vorbis) and .m4a (AAC, for iOS).
// All sounds are made here from noise and sine waves: no samples, no third-party audio.
// Run: node src/art/build-sounds.mjs (needs ffmpeg on PATH). Edit here, not the audio files.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'audio');
const RATE = 44100;
const TARGET_LUFS = -16;

// ---- tiny synth kit ----
let seed = 1;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const noise = () => rand() * 2 - 1;
const buf = (sec) => new Float32Array(Math.round(sec * RATE));
const t = (i) => i / RATE;
const env = (x, attack, decay) => (x < attack ? x / attack : Math.exp(-(x - attack) / decay));
// One-pole filters, run in place.
function lowpass(a, hz) {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE);
  let y = 0;
  for (let i = 0; i < a.length; i++) a[i] = y += k * (a[i] - y);
  return a;
}
function highpass(a, hz) {
  const low = lowpass(Float32Array.from(a), hz);
  for (let i = 0; i < a.length; i++) a[i] -= low[i];
  return a;
}
const bandpass = (a, lo, hi) => lowpass(highpass(a, lo), hi);
function mix(into, from, at = 0, gain = 1) {
  const o = Math.round(at * RATE);
  for (let i = 0; i < from.length && o + i < into.length; i++) into[o + i] += from[i] * gain;
  return into;
}
// A filtered click: the building block of cracks, crunches and clicks.
function click(sec, lo, hi, decay) {
  const a = buf(sec);
  for (let i = 0; i < a.length; i++) a[i] = noise() * env(t(i), 0.0008, decay);
  return bandpass(a, lo, hi);
}
// A sine whose pitch glides from f0 to f1, with an envelope.
function tone(sec, f0, f1, attack, decay, partials = [[1, 1]]) {
  const a = buf(sec);
  let ph = 0;
  for (let i = 0; i < a.length; i++) {
    const f = f0 * (f1 / f0) ** (i / a.length);
    ph += (2 * Math.PI * f) / RATE;
    let s = 0;
    for (const [mult, amp] of partials) s += amp * Math.sin(ph * mult);
    a[i] = s * env(t(i), attack, decay);
  }
  return a;
}
// Loops: fold the tail over the head so the seam is a crossfade.
function loopable(a, fade) {
  const n = Math.round(fade * RATE), out = a.slice(0, a.length - n);
  for (let i = 0; i < n; i++) {
    const w = i / n;
    out[i] = out[i] * w + a[a.length - n + i] * (1 - w);
  }
  return out;
}

// ---- the sounds ----
const SOUNDS = {
  // knife through toast: a dry run of crackles, then the board
  crunch() {
    seed = 11;
    const a = buf(0.42);
    for (let k = 0; k < 14; k++) mix(a, click(0.05, 1500 + rand() * 2500, 7000, 0.006 + rand() * 0.01), 0.02 + k * 0.022 + rand() * 0.01, 0.5 + rand() * 0.5);
    mix(a, click(0.12, 150, 900, 0.03), 0.33, 0.8);
    return a;
  },
  // butter knife on toast: soft, rough, a stroke per half second; loops
  scrape() {
    seed = 12;
    const a = buf(0.64);
    for (let i = 0; i < a.length; i++) a[i] = noise() * (0.35 + 0.65 * Math.sin(Math.PI * ((t(i) * 3.125) % 1)) ** 2);
    return loopable(bandpass(a, 1800, 5200), 0.04);
  },
  // egg on the pan rim: two taps, then the shell gives
  crack() {
    seed = 13;
    const a = buf(0.32);
    mix(a, click(0.04, 900, 5000, 0.004), 0.0, 0.8);
    mix(a, click(0.04, 900, 5000, 0.004), 0.1, 0.9);
    for (let k = 0; k < 6; k++) mix(a, click(0.03, 2000, 8000, 0.003), 0.17 + k * 0.012 + rand() * 0.006, 0.6);
    mix(a, click(0.12, 200, 1200, 0.04), 0.2, 0.5);
    return a;
  },
  // frying: hiss with random spits; loops. Code raises its volume as the egg browns.
  sizzle() {
    seed = 14;
    const a = buf(1.64);
    for (let i = 0; i < a.length; i++) a[i] = noise() * 0.18;
    highpass(a, 3000);
    for (let k = 0; k < 70; k++) mix(a, click(0.02, 2500, 9000, 0.002 + rand() * 0.003), rand() * 1.6, 0.3 + rand() * 0.7);
    return loopable(a, 0.08);
  },
  // café bed: room tone, a low murmur of voices, the odd cup clink; 30 s, loops. Played quietly by code.
  ambience() {
    seed = 31;
    const sec = 31;
    const a = buf(sec);
    // room tone: slowly breathing low rumble
    const room = buf(sec);
    for (let i = 0; i < room.length; i++) room[i] = noise();
    lowpass(room, 380);
    for (let i = 0; i < room.length; i++) room[i] *= 0.7 + 0.3 * Math.sin(2 * Math.PI * 0.13 * t(i));
    mix(a, room, 0, 1.4);
    // murmur: bursts of band-limited noise shaped like syllables, a few voices at different pitches
    for (let v = 0; v < 4; v++) {
      const voice = buf(sec);
      for (let i = 0; i < voice.length; i++) voice[i] = noise();
      bandpass(voice, 180 + v * 90, 900 + v * 260);
      let at = rand() * 2;
      const phrases = [];
      while (at < sec - 3) {
        const len = 0.8 + rand() * 1.6, rate = 3.5 + rand() * 2.5;
        phrases.push([at, len, rate]);
        at += len + 1 + rand() * 3;
      }
      for (const [start, len, rate] of phrases) {
        for (let i = Math.round(start * RATE); i < Math.min(voice.length, Math.round((start + len) * RATE)); i++) {
          const x = t(i) - start;
          const syll = Math.sin(Math.PI * ((x * rate) % 1)) ** 2;
          a[i] += voice[i] * syll * Math.sin((Math.PI * x) / len) * 1.3;
        }
      }
    }
    // cups and spoons: a few soft clinks
    for (const at of [4.2, 9.7, 13.1, 19.6, 24.4, 28.2]) mix(a, tone(0.5, 3300 + rand() * 1500, 3300 + rand() * 1500, 0.001, 0.07, [[1, 1], [2.7, 0.4]]), at, 0.12);
    return loopable(lowpass(a, 6500), 1);
  },
  // toaster lever: a slide down and a latch
  lever() {
    seed = 15;
    const a = buf(0.3);
    const slide = buf(0.12);
    for (let i = 0; i < slide.length; i++) slide[i] = noise() * (i / slide.length) * 0.4;
    mix(a, bandpass(slide, 600, 3000), 0);
    mix(a, click(0.06, 400, 3000, 0.008), 0.12, 1);
    mix(a, tone(0.12, 180, 140, 0.002, 0.03), 0.12, 0.5);
    return a;
  },
  // toast pops: a latch click and a little spring boing
  pop() {
    seed = 16;
    const a = buf(0.5);
    mix(a, click(0.05, 600, 4000, 0.006), 0, 1);
    const boing = buf(0.42);
    let ph = 0;
    for (let i = 0; i < boing.length; i++) {
      ph += (2 * Math.PI * (330 + 60 * Math.sin(2 * Math.PI * 18 * t(i)) * Math.exp(-t(i) * 6))) / RATE;
      boing[i] = Math.sin(ph) * env(t(i), 0.004, 0.12);
    }
    return mix(a, boing, 0.02, 0.6);
  },
  // a plate set down: a bright ceramic clink
  clink() {
    return tone(0.6, 2210, 2200, 0.001, 0.12, [[1, 0.6], [1.58, 0.35], [2.37, 0.25], [3.91, 0.12]]);
  },
  // cheese landing on warm toast: a soft, low plop
  plop() {
    seed = 17;
    const a = tone(0.26, 260, 110, 0.004, 0.06);
    return mix(a, click(0.05, 200, 1500, 0.01), 0, 0.25);
  },
  // a happy customer: two quick rising notes
  chirp() {
    const a = buf(0.34);
    mix(a, tone(0.14, 880, 1320, 0.01, 0.05, [[1, 1], [2, 0.15]]), 0);
    return mix(a, tone(0.18, 1175, 1760, 0.01, 0.07, [[1, 1], [2, 0.15]]), 0.12);
  },
  // coins: two bright bell notes
  coin() {
    const bell = [[1, 1], [2.76, 0.25], [5.4, 0.08]];
    const a = buf(0.55);
    mix(a, tone(0.25, 1568, 1568, 0.001, 0.05, bell), 0, 0.7);
    return mix(a, tone(0.45, 2093, 2093, 0.001, 0.14, bell), 0.07);
  },
  // the toaster's ding
  ding() {
    return tone(0.9, 1318.5, 1318.5, 0.002, 0.28, [[1, 1], [2.0, 0.2], [3.0, 0.08], [4.2, 0.05]]);
  },
  // UI: a soft tick and a button press
  tick() {
    seed = 18;
    return click(0.04, 2000, 6000, 0.003);
  },
  button() {
    return tone(0.12, 520, 680, 0.002, 0.03, [[1, 1], [2, 0.1]]);
  },
};

// ---- write ----
const tmp = mkdtempSync(join(tmpdir(), 'gtgt-sfx-'));
function wav(path, a) {
  const pcm = Buffer.alloc(44 + a.length * 2);
  pcm.write('RIFF', 0);
  pcm.writeUInt32LE(36 + a.length * 2, 4);
  pcm.write('WAVEfmt ', 8);
  pcm.writeUInt32LE(16, 16);
  pcm.writeUInt16LE(1, 20);
  pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(RATE, 24);
  pcm.writeUInt32LE(RATE * 2, 28);
  pcm.writeUInt16LE(2, 32);
  pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36);
  pcm.writeUInt32LE(a.length * 2, 40);
  for (let i = 0; i < a.length; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, a[i])) * 32767), 44 + i * 2);
  writeFileSync(path, pcm);
}
// Loudest 400 ms momentary loudness (EBU R128). Short effects have no meaningful integrated loudness,
// so they are matched to TARGET_LUFS on their loudest moment instead.
function maxMomentary(path) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', path, '-af', 'apad=pad_dur=0.4,ebur128', '-f', 'null', '-'], { encoding: 'utf8' });
  return Math.max(...[...r.stderr.matchAll(/ M:\s*(-?[\d.]+)/g)].map((m) => +m[1]).filter((v) => v > -70));
}
mkdirSync(OUT, { recursive: true });
let total = 0;
const report = [];
// Long beds are encoded small: mono, 22.05 kHz, 32 kbps (their detail sits under 8 kHz).
const BED = { ambience: { rate: '22050', ogg: ['-c:a', 'libvorbis', '-b:a', '32k'], m4a: ['-c:a', 'aac', '-b:a', '32k'] } };
// `node build-sounds.mjs ambience` rebuilds just the named sounds, leaving the other files untouched.
const only = process.argv.slice(2);
for (const [name, make] of Object.entries(SOUNDS)) {
  if (only.length && !only.includes(name)) continue;
  const a = make();
  // fade the last 10 ms so nothing ends in a click (loops are already seamless)
  if (!['scrape', 'sizzle', 'ambience'].includes(name)) for (let i = 0; i < 441 && i < a.length; i++) a[a.length - 1 - i] *= i / 441;
  let peak = 0;
  for (const s of a) peak = Math.max(peak, Math.abs(s));
  for (let i = 0; i < a.length; i++) a[i] *= 0.5 / peak;
  const raw = join(tmp, `${name}.wav`);
  wav(raw, a);
  // measure, then gain to the target on the loudest moment, capped so peaks stay under -1 dBFS
  const maxM = maxMomentary(raw);
  const gainDb = Math.min(TARGET_LUFS - maxM, 20 * Math.log10(0.89 / 0.5));
  const files = [];
  for (const [ext, codec] of [['ogg', BED[name]?.ogg ?? ['-c:a', 'libvorbis', '-q:a', '3']], ['m4a', BED[name]?.m4a ?? ['-c:a', 'aac', '-b:a', '64k']]]) {
    const dest = join(OUT, `${name}.${ext}`);
    execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af', `volume=${gainDb.toFixed(2)}dB`, '-ac', '1', ...(BED[name] ? ['-ar', BED[name].rate] : []), ...codec, dest]);
    const size = statSync(dest).size;
    total += size;
    files.push(`${ext} ${(size / 1024).toFixed(1)} KB`);
  }
  report.push(`${name.padEnd(7)} ${(a.length / RATE).toFixed(2)} s  loudest ${(maxM + gainDb).toFixed(1)} LUFS  ${files.join(', ')}`);
}
console.log(report.join('\n'));
console.log(`${Object.keys(SOUNDS).length} sounds, ${(total / 1024).toFixed(1)} KB`);
