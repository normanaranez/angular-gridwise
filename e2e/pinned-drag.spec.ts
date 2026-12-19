// A pointer drag across pinned regions (React: dnd-kit's one DndContext finds the nearest same-parent column by
// position; moveColumn then pins a top-level column to the side it lands on). Angular: each region renders its own
// drop lists, so the context's bridge finds the nearest sibling across them.
import { expect, test } from '@playwright/test';
import { drag, openExample } from './helpers';

const header = (grid: import('@playwright/test').Locator, id: string) =>
  grid.locator(`[role="columnheader"][data-col-id="${id}"]:not(.cdk-drag-preview):not(.cdk-drag-placeholder)`);

test('dragging a column onto a pinned-right column pins it there', async ({ page }) => {
  const grid = await openExample(page, 'features/pinning', 'Pinning');
  await drag(page, header(grid, 'email'), header(grid, 'joined'), 0.6);
  await expect(grid.locator('.dg-pinned-end [role="columnheader"][data-col-id="email"]')).toHaveCount(1);
});
