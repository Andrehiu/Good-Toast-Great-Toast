// Drives the game like a thumb: real touch events through the browser's input pipeline, one reaction delay between actions.
import type { CDPSession, Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

export type Pt = readonly [number, number];
export const OUT = 'tests/live/out';

export const line = (a: Pt, b: Pt, n = 8): Pt[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n] as const);

export class Driver {
  readonly errors: string[] = [];
  private constructor(readonly page: Page, private readonly cdp: CDPSession, readonly reactionMs: number) {
    page.on('pageerror', (e) => this.errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && this.errors.push(m.text()));
  }

  static async open(page: Page, { reactionMs = 250, url = '/' } = {}): Promise<Driver> {
    mkdirSync(OUT, { recursive: true });
    const d = new Driver(page, await page.context().newCDPSession(page), reactionMs);
    await page.goto(url);
    return d;
  }

  /** The bot's reaction time: a pause before every action. */
  think = (ms = this.reactionMs): Promise<void> => this.page.waitForTimeout(ms);

  private send(type: 'touchStart' | 'touchMove' | 'touchEnd', p?: Pt): Promise<unknown> {
    return this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  }

  /** Press at path[0], move through the rest, release. */
  async gesture(path: readonly Pt[], holdMs = 0): Promise<void> {
    await this.send('touchStart', path[0]);
    for (const p of path.slice(1)) {
      await this.send('touchMove', p);
      await this.page.waitForTimeout(12);
    }
    if (holdMs) await this.page.waitForTimeout(holdMs);
    await this.send('touchEnd');
  }

  async tap(p: Pt): Promise<void> {
    await this.think();
    await this.gesture([p]);
  }

  async swipe(a: Pt, b: Pt, steps = 8): Promise<void> {
    await this.think();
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

  async tapOn(selector: string): Promise<void> {
    await this.tap(await this.center(selector));
  }

  /** Drag one element onto another. Both must be on screen: a thumb cannot reach past the edge. */
  async dragOnto(from: string, to: string): Promise<void> {
    const a = await this.center(from);
    const b = await this.center(to);
    const { width, height } = this.page.viewportSize()!;
    for (const [name, p] of [[from, a], [to, b]] as const) {
      if (p[0] < 0 || p[0] > width || p[1] < 0 || p[1] > height) {
        await this.shot('fail');
        throw new Error(`${name} is off screen at ${Math.round(p[0])},${Math.round(p[1])}`);
      }
    }
    await this.swipe(a, b, 10);
  }

  shot(name: string): Promise<Buffer> {
    return this.page.screenshot({ path: `${OUT}/${name}.png` });
  }
}
