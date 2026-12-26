// Start-up behind the loading cover. The cover and its "Try again" live in index.html, so they work even when this
// script never arrives; here the game takes the cover away, or says that it could not start.

export const BOOT_FAILED = 'The café could not open. Check your connection and try again.';

/** Run the start-up. The cover goes when the game is ready; if it fails, `say` puts the reason and a retry on it. */
export async function bootBehind(cover: { remove(): void } | null, start: () => Promise<void>, say: (text: string) => void): Promise<boolean> {
  try {
    await start();
    cover?.remove();
    return true;
  } catch (error) {
    console.error(error);
    say(BOOT_FAILED);
    return false;
  }
}
