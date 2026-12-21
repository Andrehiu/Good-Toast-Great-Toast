// Haptics preference, remembered on this device like gtgt.muted. The vibration calls themselves arrive with card S3.
const KEY = 'gtgt.haptics';
let on = true;
try {
  on = localStorage.getItem(KEY) !== '0';
} catch {
  /* storage is optional */
}

export const hapticsOn = (): boolean => on;

export function setHapticsOn(v: boolean): void {
  on = v;
  try {
    localStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    /* storage is optional */
  }
}
