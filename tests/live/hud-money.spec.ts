import { expect, test } from '@playwright/test';
import { COST } from '../../src/game/content';
import { Driver } from './driver';

test('loading bread shows its ingredient cost and keeps earnings at zero', async ({ page }, testInfo) => {
  const d = await Driver.open(page);
  await d.tapOn('#b1');
  await expect(page.locator('#earnings')).toHaveText('$0.00');
  await expect(page.locator('#ingredient-cost')).toBeHidden();

  await d.dragOnto('bin', 'toaster0');
  await expect(page.locator('#earnings')).toHaveText('$0.00');
  await expect(page.locator('#ingredient-cost')).toHaveText(`Ingredients −$${COST.bread.toFixed(2)}`);
  await expect(page.locator('#ingredient-cost')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('042-hud.png') });
});
