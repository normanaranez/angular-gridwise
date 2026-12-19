// The fill handle with a real pointer (jsdom fires mouseenter by hand in tests/components/FillHandle.spec.ts).
// React: features/fill/useFillHandle.ts's mouse down on the handle, mouse enter on cells, and document mouse up.
import { expect, test, type Page } from '@playwright/test';

const grid = (page: Page) => page.locator('[aria-label="Rows"][role="grid"]');
const cell = (page: Page, id: string) => grid(page).locator(`[role="row"][data-row-id="${id}"] [role="gridcell"][data-col-id="name"]`);

test.describe('fill handle (pointer)', () => {
  test('dragging the handle down three rows copies the value into them', async ({ page }) => {
    await page.goto('__spike/rows?edit=1');
    await cell(page, 'r1').click();
    const handle = cell(page, 'r1').locator('[data-dg-fill-handle]');
    await expect(handle).toBeVisible();
    const from = (await handle.boundingBox())!;
    const to = (await cell(page, 'r4').boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(from.x + ((to.x + 40 - from.x) * i) / 10, from.y + ((to.y + to.height / 2 - from.y) * i) / 10);
    await expect(cell(page, 'r4')).toHaveAttribute('data-fill', 'true');
    await page.mouse.up();
    for (const id of ['r2', 'r3', 'r4']) await expect(cell(page, id)).toHaveText('Item 1');
    await expect(cell(page, 'r5')).toHaveText('Item 5');
    await expect(cell(page, 'r4')).toHaveAttribute('aria-selected', 'true');
    await expect(cell(page, 'r4').locator('[data-dg-fill-handle]')).toBeVisible();
  });
});
