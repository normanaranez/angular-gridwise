// Row drag with a real pointer (jsdom has no layout: elementFromPoint and rects are stubbed in
// tests/components/RowDrag.spec.ts). React: features/rowDrag/useRowDrag.ts's mouse handlers and autoscroll frame.
import { expect, test, type Locator, type Page } from '@playwright/test';

const grid = (page: Page) => page.locator('[aria-label="Rows"][role="grid"], [aria-label="Rows"][role="treegrid"]');
const row = (page: Page, id: string) => grid(page).locator(`[role="row"][data-row-id="${id}"]`);
const grip = (page: Page, id: string) => row(page, id).locator('[data-dg-drag-handle]');
const drop = (page: Page) => page.getByTestId('drop');

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error('not visible');
  return b;
}

/** Presses on the grip, moves to (x, y) in steps. The caller lets go. */
async function lift(page: Page, id: string, x: number, y: number) {
  const g = await box(grip(page, id));
  const from = { x: g.x + g.width / 2, y: g.y + g.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(from.x + ((x - from.x) * i) / 10, from.y + ((y - from.y) * i) / 10);
}

test.describe('row drag (pointer)', () => {
  test('a row let go over the lower half of another drops after it', async ({ page }) => {
    await page.goto('__spike/rows');
    const target = await box(row(page, 'r3'));
    await lift(page, 'r1', target.x + 60, target.y + target.height * 0.8);
    await expect(row(page, 'r3')).toHaveAttribute('data-drop', 'after');
    await expect(page.locator('[data-dg-drag-preview]')).toContainText('Item 1: after Item 3');
    await page.mouse.up();
    await expect(drop(page)).toHaveText('r1 after r3');
    await expect(page.locator('[data-dg-drag-preview]')).toHaveCount(0);
  });

  test('a row let go over the middle of a tree row drops inside it', async ({ page }) => {
    await page.goto('__spike/rows?tree=1');
    const target = await box(row(page, 'c'));
    await lift(page, 'b', target.x + 60, target.y + target.height / 2);
    await expect(row(page, 'c')).toHaveAttribute('data-drop', 'inside');
    await page.mouse.up();
    await expect(drop(page)).toHaveText('b inside c');
  });

  test('holding a row near the bottom edge scrolls the grid', async ({ page }) => {
    await page.goto('__spike/rows');
    const g = await box(grid(page));
    await lift(page, 'r1', g.x + 60, g.y + g.height - 10);
    await expect.poll(() => grid(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
    await page.mouse.up();
    await expect(drop(page)).not.toHaveText('');
  });

  test('Escape during a pointer drag cancels it', async ({ page }) => {
    await page.goto('__spike/rows');
    const target = await box(row(page, 'r3'));
    await lift(page, 'r1', target.x + 60, target.y + target.height * 0.8);
    await expect(row(page, 'r3')).toHaveAttribute('data-drop', 'after');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-drop]')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.cursor)).toBe('');
    await page.mouse.move(target.x + 61, target.y + target.height * 0.8 + 1);
    await page.mouse.up();
    await expect(drop(page)).toHaveText('');
  });
});
