import { expect, test } from '@playwright/test';

test('effects volume and vibration choices are remembered after a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await page.locator('#settings').tap();
  await page.locator('#effects-volume').fill('40');
  await page.locator('#haptics-on').uncheck();
  await page.screenshot({ path: 'tests/live/out/settings-dialog.png' });
  expect(await page.evaluate(() => [localStorage.getItem('gtgt.effects'), localStorage.getItem('gtgt.haptics')])).toEqual(['0.4', '0']);
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await page.locator('#settings').tap();
  await expect(page.locator('#effects-volume')).toHaveValue('40');
  await expect(page.locator('#haptics-on')).not.toBeChecked();
  // the mute button stays independent of the saved level
  await expect(page.locator('#mute')).toHaveAttribute('aria-pressed', 'false');
});
