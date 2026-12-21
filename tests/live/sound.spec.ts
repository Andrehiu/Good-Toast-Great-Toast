import { expect, test } from '@playwright/test';
import { Driver } from './driver';

declare global {
  interface Window {
    soundTest: { state: AudioContextState | 'interrupted'; loopStarts: number; loopStops: number };
  }
}

test('a tap and returning to the page recover audio and restart the active sizzle', async ({ page }) => {
  await page.addInitScript(() => {
    const sound: Window['soundTest'] = { state: 'suspended', loopStarts: 0, loopStops: 0 };
    window.soundTest = sound;
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => sound.state });
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = async function () {
      await resume.call(this);
      sound.state = 'running';
    };
    // Count only the short sizzle loop; the 30 s café bed also loops and runs all day.
    const isSizzle = (node: AudioBufferSourceNode): boolean => node.loop && !!node.buffer && node.buffer.duration < 5;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      if (isSizzle(this)) sound.loopStarts++;
    };
    const stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.stop = function (...args) {
      stop.apply(this, args);
      if (isSizzle(this)) sound.loopStops++;
    };
  });

  const d = await Driver.open(page);
  await d.tapOn('#b1');
  await d.tapOn('[data-reply="ok"]');
  await d.dragOnto('carton', 'pan0');
  const audio = () => page.evaluate(() => window.soundTest);
  await expect.poll(audio).toEqual({ state: 'running', loopStarts: 1, loopStops: 0 });

  await page.evaluate(() => { window.soundTest.state = 'suspended'; });
  await d.tapOn('#clock');
  await expect.poll(audio).toEqual({ state: 'running', loopStarts: 2, loopStops: 1 });

  const dispatchVisibility = (visibility: DocumentVisibilityState) => page.evaluate((state) => {
    Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, visibility);

  await page.evaluate(() => { window.soundTest.state = 'interrupted'; });
  await dispatchVisibility('hidden');
  expect(await audio()).toEqual({ state: 'interrupted', loopStarts: 2, loopStops: 1 });
  await dispatchVisibility('visible');
  await expect.poll(audio).toEqual({ state: 'running', loopStarts: 3, loopStops: 2 });
  expect(d.errors).toEqual([]);
});
