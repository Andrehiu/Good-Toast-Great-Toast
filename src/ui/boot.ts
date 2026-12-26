// The cover over the page while the game loads. It lives in index.html, so it shows before any script or art arrives.

export interface Cover {
  textContent: string | null;
  append(node: unknown): void;
  remove(): void;
}
export interface BootDeps {
  /** A button that reloads the page. */
  retry(): unknown;
  /** Runs `fn` after `ms`; returns a cancel. */
  after(ms: number, fn: () => void): () => void;
}

/** Long enough for a slow phone connection; the game still opens by itself if the art arrives later. */
export const SLOW_MS = 12_000;

/** Run the start-up. The cover goes when the game is ready; a failed or slow load says so and offers another try. */
export async function bootBehind(cover: Cover | null, start: () => Promise<void>, deps: BootDeps): Promise<boolean> {
  const say = (text: string): void => {
    if (!cover) return;
    cover.textContent = text;
    cover.append(deps.retry());
  };
  const cancel = deps.after(SLOW_MS, () => say('Still loading. A slow connection can take a while.'));
  try {
    await start();
    cover?.remove();
    return true;
  } catch (error) {
    console.error(error);
    say('The café could not open. Check your connection and try again.');
    return false;
  } finally {
    cancel();
  }
}
