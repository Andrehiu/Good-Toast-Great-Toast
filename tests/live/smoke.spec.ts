import { expect, test } from '@playwright/test';

test('the game page loads at phone landscape size', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  expect(errors).toEqual([]);
});
