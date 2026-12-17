// Phase 1 spike: what the grid needs from @angular/cdk/drag-drop (React: dnd-kit in HeaderDndContext / GroupPanel)
// and from @tanstack/angular-virtual in a real browser. Removed in Phase 4 with the spike pages.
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
const order = (page: Page, group: string) =>
  page.getByTestId(group).locator('[role="columnheader"]:not(.cdk-drag-preview)').evaluateAll((els) => els.map((e) => e.getAttribute('data-col-id')));

test.describe('CDK drag-drop', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/__spike/drag');
    await expect(header(page, 'a1')).toBeVisible();
  });

  test('a 5 px move does not start a drag (threshold 6 px)', async ({ page }) => {
    const start = await center(header(page, 'a1'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 5, start.y);
    await expect(page.locator('.cdk-drag-preview')).toHaveCount(0);
    await page.mouse.move(start.x + 12, start.y);
    await expect(page.locator('.cdk-drag-preview')).toHaveCount(1);
    await page.mouse.up();
  });

  test('pointer reorder within a group', async ({ page }) => {
    const target = await center(header(page, 'a3'));
    await drag(page, header(page, 'a1'), { x: target.x + 40, y: target.y });
    await expect.poll(() => order(page, 'group-a')).toEqual(['a2', 'a3', 'a1']);
  });

  test('the drag is locked to the horizontal axis without a group panel', async ({ page }) => {
    await page.getByTestId('lock-axis').check();
    const origin = await header(page, 'a1').boundingBox();
    const start = await center(header(page, 'a1'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 10, start.y + 10);
    await page.mouse.move(start.x + 20, start.y + 60);
    const preview = await page.locator('.cdk-drag-preview').boundingBox();
    await page.mouse.up();
    expect(Math.abs((preview?.y ?? -100) - (origin?.y ?? 0))).toBeLessThan(2);
  });

  test('a column dropped outside its group snaps back', async ({ page }) => {
    // Pass over a3 first, so CDK has sorted a1 to the end of group A, then let go over group B.
    const a1 = await center(header(page, 'a1'));
    const a3 = await center(header(page, 'a3'));
    const b2 = await center(header(page, 'b2'));
    await page.mouse.move(a1.x, a1.y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(a1.x + ((a3.x + 40 - a1.x) * i) / 10, a1.y);
    // CDK sorts with transforms (the DOM order changes only on drop): the placeholder now sits where a3 was.
    const a3Left = a3.x - 64;
    await expect
      .poll(async () => Math.round(((await page.locator('[data-testid="group-a"] .cdk-drag-placeholder').boundingBox())?.x ?? 0) - a3Left))
      .toBe(0);
    for (let i = 1; i <= 10; i++) await page.mouse.move(a3.x + 40 + ((b2.x - a3.x - 40) * i) / 10, a1.y);
    await page.mouse.up();
    await expect.poll(() => order(page, 'group-a')).toEqual(['a1', 'a2', 'a3']);
    await expect.poll(() => order(page, 'group-b')).toEqual(['b1', 'b2']);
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
    await page.goto('/__spike/virtual');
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
