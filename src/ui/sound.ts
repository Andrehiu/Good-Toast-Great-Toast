// One soft beep, made with the browser's own audio. No files, no network.
let ac: AudioContext | null = null;

export function unlockAudio(): void {
  try {
    ac = ac ?? new AudioContext();
    void ac.resume();
  } catch {
    ac = null;
  }
}

export function beep(): void {
  if (!ac) return;
  try {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = 1320;
    g.gain.setValueAtTime(0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.35);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + 0.35);
  } catch {
    /* audio is optional */
  }
}
