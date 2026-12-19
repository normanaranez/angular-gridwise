// A pointer drag across pinned regions (React: dnd-kit's one DndContext finds the nearest same-parent column by
// position; moveColumn then pins a top-level column to the side it lands on). Angular: each region renders its own
// drop lists, so the context's bridge finds the nearest sibling across them.
import { expect, test } from '@playwright/test';
import { drag, leafOrder, openExample } from './helpers';

const header = (grid: import('@playwright/test').Locator, id: string) =>
  grid.locator(`[role="columnheader"][data-col-id="${id}"]:not(.cdk-drag-preview):not(.cdk-drag-placeholder)`);

test('dragging a column onto a pinned-right column pins it there', async ({ page }) => {
  const grid = await openExample(page, 'features/pinning', 'Pinning');
  await drag(page, header(grid, 'email'), header(grid, 'joined'), 0.6);
  await expect(grid.locator('.dg-pinned-end [role="columnheader"][data-col-id="email"]')).toHaveCount(1);
});

// React disables system columns as drop targets (`useSortable({ disabled })`), so closestCenter skips them.
test('a column let go over the checkbox column lands at the first movable column', async ({ page }) => {
  const grid = await openExample(page, 'theming', 'Theming');
  const select = await grid.locator('[role="columnheader"][data-col-id="__select__"]').boundingBox();
  const email = header(grid, 'email');
  const from = await email.boundingBox();
  if (!select || !from) throw new Error('not visible');
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 - 10, from.y + from.height / 2, { steps: 3 });
  await page.mouse.move(select.x + select.width / 2, from.y + from.height / 2, { steps: 12 });
  await page.waitForTimeout(100);
  await page.mouse.up();
  await expect.poll(async () => (await leafOrder(grid)).filter((id) => !id.startsWith('__')).slice(0, 3)).toEqual(['email', 'firstName', 'lastName']);
});
