// Phase 1 spike: what the grid needs from @angular/cdk/drag-drop (React: dnd-kit in HeaderDndContext / GroupPanel)
// and from @tanstack/angular-virtual in a real browser. Header drag moved to header-drag.spec.ts (Phase 4b); the group
// panel and virtualization checks go when those features' own e2e specs land.
import { expect, test, type Locator, type Page } from '@playwright/test';

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
  const start = await center(from);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  // Several steps, as a real pointer does; CDK sorts on pointer moves.
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(start.x + ((to.x - start.x) * i) / steps, start.y + ((to.y - start.y) * i) / steps);
  }
  await page.mouse.up();
}

// CDK's preview and placeholder are clones with the same attributes: pin the real header in its list.
const header = (page: Page, id: string) =>
  page.locator(`[data-testid^="group-"] > [data-col-id="${id}"]:not(.cdk-drag-preview):not(.cdk-drag-placeholder)`);

test.describe('CDK drag-drop', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('__spike/drag');
    await expect(header(page, 'a1')).toBeVisible();
  });

  test('dropping a header on the group panel reports the item and insert index', async ({ page }) => {
    // With the group panel shown the drag is free on y (React: axis 'free'), so the header can reach the panel.
    const chips = page.getByTestId('group-panel').locator('[data-chip]');
    const between = await chips.nth(1).boundingBox();
    if (!between) throw new Error('no chip');
    await drag(page, header(page, 'b1'), { x: between.x + 2, y: between.y + between.height / 2 });
    await expect(page.getByTestId('log')).toContainText(/grouped b1 at [01]/);
  });
});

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
