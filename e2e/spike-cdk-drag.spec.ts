// Phase 1 spike: what the grid needs from @tanstack/angular-virtual in a real browser. Header drag moved to
// header-drag.spec.ts (Phase 4b) and the group panel to group-panel.spec.ts (Phase 4c); the virtualization check goes
// when its own e2e spec lands.
import { expect, test, type Locator, type Page } from '@playwright/test';

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.describe('angular-virtual in a browser', () => {
  test('measures rendered rows and aligns scrollToIndex(end) above the bottom stack', async ({ page }) => {
    await page.goto('__spike/virtual');
    await page.getByTestId('to-500').click();
    const row = page.getByTestId('row-500');
    await expect(row).toBeVisible();
    await expect
      .poll(async () => {
        const r = await row.boundingBox();
        const s = await page.getByTestId('scroll').boundingBox();
        return r && s ? Math.round(s.y + s.height - 30 - (r.y + r.height)) : null;
      })
      .toBe(0);
    // Row 500 is 20 + (500 % 3) * 10 = 40 px tall: the virtualizer measured it instead of using the 20 px estimate.
    expect((await row.boundingBox())?.height).toBe(40);
  });
});
