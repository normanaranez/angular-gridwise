// Angular-only: the live example card in the built docs (text-imported source, lazy preview, docs theme picker).
import { expect, test } from '@playwright/test';
import { exampleSection, openExample } from './helpers';

test('an example card shows the grid, its source, and follows the grid theme picker', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  const grid = await openExample(page, 'getting-started', 'BasicGrid');
  const section = exampleSection(page, 'BasicGrid');
  await expect(section.getByText('basic-grid.ts')).toBeVisible();

  await page.getByRole('combobox', { name: 'Grid theme for examples' }).selectOption('material');
  await expect(section.locator('[data-dg-theme]')).toHaveAttribute('data-dg-theme', 'material');
  await page.getByRole('button', { name: 'Right-to-left examples' }).click();
  await expect(grid.locator('xpath=ancestor::*[@dir][1]')).toHaveAttribute('dir', 'rtl');

  await section.getByRole('tab', { name: 'code' }).click();
  await expect(section.locator('code')).toContainText('export class BasicGrid');
  await expect(section.getByRole('grid')).toHaveCount(0);
});
