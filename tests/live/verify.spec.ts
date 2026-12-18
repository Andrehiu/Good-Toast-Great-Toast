import { expect, test } from '@playwright/test';
import { Driver } from './driver';

test('the driver opens the game, touches it for real, and saves a screenshot', async ({ page }) => {
  const d = await Driver.open(page);
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await d.tap([420, 195]);
  await d.shot('open');
  expect(d.errors).toEqual([]);
});
