// Drives the game like a thumb: real touch events through the browser's input pipeline, one reaction delay between actions.
import { test, type CDPSession, type Page } from '@playwright/test';
import { Human } from './human';
import { appendFileSync, mkdirSync } from 'node:fs';
import type { Box } from '../../src/ui/stage';

declare global {
  interface Window {
    __gtgt: { day: import('../../src/game/types').Day | null; progress: import('../../src/game/types').Progress; moving(): boolean; feelState: typeof import("../../src/ui/views").feelState; where(name: string): Box | null; touches(): import('../../src/ui/touchLog').TouchRecording | undefined };
  }
}

export type Pt = readonly [number, number];
export const OUT = 'tests/live/out';

export const line = (a: Pt, b: Pt, n = 8): Pt[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n] as const);

export class Driver {
  human?: Human;

  practise(seed = 1): Human {
    if (!this.human) {
      const file = test.info().outputPath('practised.jsonl');
      this.human = new Human(this.cdp, this.page, 'practised', seed, gesture =>
        appendFileSync(file, JSON.stringify({ seed, ...gesture }) + '\n'));
    }
    return this.human;
  }

  readonly errors: string[] = [];
  private constructor(readonly page: Page, private readonly cdp: CDPSession, readonly reactionMs: number) {
    page.on('pageerror', (e) => this.errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && this.errors.push(m.text()));
  }

  static async open(page: Page, { reactionMs = 250, url = '/' } = {}): Promise<Driver> {
    mkdirSync(OUT, { recursive: true });
    const d = new Driver(page, await page.context().newCDPSession(page), reactionMs);
    await page.goto(url);
    await page.waitForSelector('#app[data-ready="true"]', { timeout: 30_000 });
    return d;
  }

  /** The bot's reaction time: a pause before every action. */
  think = (ms = this.reactionMs): Promise<void> => this.page.waitForTimeout(ms);

  private send(type: 'touchStart' | 'touchMove' | 'touchEnd', p?: Pt): Promise<unknown> {
    return this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  }

  /** Press at path[0], move through the rest, release. */
  async gesture(path: readonly Pt[], holdMs = 0): Promise<void> {
    await this.think();
    await this.send('touchStart', path[0]);
    for (const p of path.slice(1)) {
      await this.send('touchMove', p);
    }
    if (holdMs) await this.page.waitForTimeout(holdMs);
    await this.send('touchEnd');
  }

  async tap(p: Pt): Promise<void> {
    if (this.human) return this.human.tap(p);
    await this.gesture([p]);
  }

  async swipe(a: Pt, b: Pt, steps = 8): Promise<void> {
    if (this.human) return this.human.drag(a, b, { allowMiss: false });
    await this.gesture(line(a, b, steps));
  }

  /** Where an element is. Fails fast (5 s) with a screenshot, so a bot that lost track of the game stops instead of hanging. */
  async box(selector: string): Promise<{ x: number; y: number; width: number; height: number }> {
    const box = await this.page.locator(selector).first().boundingBox({ timeout: 5000 }).catch(async (e: Error) => {
      await this.shot('fail');
      throw e;
    });
    if (!box) throw new Error(`not visible: ${selector}`);
    return box;
  }

  async center(selector: string): Promise<Pt> {
    const box = await this.box(selector);
    return [box.x + box.width / 2, box.y + box.height / 2];
  }

  /** Where a thing in the play area is: asks the game, since the canvas has no elements. Fails with a screenshot if it is not there. */
  async boxOf(name: string): Promise<{ x: number; y: number; width: number; height: number }> {
    const b = await this.page.evaluate((n) => window.__gtgt.where(n), name);
    if (!b) {
      await this.shot('fail');
      throw new Error(`not there: ${name}`);
    }
    return b;
  }

  async centerOf(name: string): Promise<Pt> {
    // A tray can enter the viewport before the camera has finished sliding.
    await this.page.waitForFunction(() => !window.__gtgt.moving());
    const b = await this.boxOf(name);
    return [b.x + b.width / 2, b.y + b.height / 2];
  }

  async tapOnThing(name: string): Promise<void> {
    await this.tap(await this.centerOf(name));
  }

  async tapOn(selector: string): Promise<void> {
    await this.tap(await this.center(selector));
  }

  async dragOnto(from: string, to: string): Promise<void> {
    await this.page.waitForFunction(names => names.every(name => {
      const box = window.__gtgt.where(name);
      if (!box) return false;
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      return x >= 0 && x < innerWidth && y >= 0 && y < innerHeight;
    }), [from, to], { timeout: 30_000 });
    if (this.human) return this.human.drag(await this.centerOf(from), await this.centerOf(to));
    // Carry the plate through the counter before releasing it over the customer.
    await this.swipe(await this.centerOf(from), await this.centerOf(to), to.startsWith('cust') ? 3 : 5);
  }

  shot(name: string): Promise<Buffer> {
    return this.page.screenshot({ path: `${OUT}/${name}.png` });
  }
}
