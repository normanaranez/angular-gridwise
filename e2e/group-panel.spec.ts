// The group panel in a real browser (jsdom has no layout, so CDK can't drag there). React: dnd-kit in GroupPanel and
// HeaderDndContext; the chips' keyboard drag is covered by tests/components/GroupPanel.spec.ts.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { previewLook } from './helpers';

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Presses on `from`, moves to each point in steps (CDK sorts on pointer moves), lets go. */
async function drag(page: Page, from: Locator, ...points: { x: number; y: number }[]) {
  let at = await center(from);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  for (const to of points) {
    for (let i = 1; i <= 10; i++) await page.mouse.move(at.x + ((to.x - at.x) * i) / 10, at.y + ((to.y - at.y) * i) / 10);
    at = to;
  }
  await page.mouse.up();
}

const grid = (page: Page) => page.getByRole('treegrid', { name: 'People' });
const panel = (page: Page) => page.getByRole('region', { name: 'Group by this column' });
// CDK's preview and placeholder are clones: pin the real ones.
const header = (page: Page, id: string) =>
  grid(page).locator(`[role="columnheader"][data-col-id="${id}"]:not(.cdk-drag-preview):not(.cdk-drag-placeholder)`);
const chip = (page: Page, id: string) => panel(page).locator(`[data-dg-group-chip="${id}"]:not(.cdk-drag-preview):not(.cdk-drag-placeholder)`);
const label = (page: Page, id: string) => chip(page, id).getByRole('button').first();

test.describe('group panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('__spike/grid?groupPanel=city,age');
    await expect(chip(page, 'city')).toBeVisible();
  });

  test('a header dropped on the panel groups at the drop position', async ({ page }) => {
    // Let go just before the first chip: the new group goes first.
    const first = await chip(page, 'city').boundingBox();
    if (!first) throw new Error('no chip');
    const above = await center(header(page, 'lastName'));
    await drag(page, header(page, 'lastName'), { x: above.x, y: first.y + first.height / 2 }, { x: first.x - 4, y: first.y + first.height / 2 });
    await expect(page.getByTestId('grouping')).toHaveText('lastName,city,age');
  });

  test('a chip dragged past another reorders the grouping', async ({ page }) => {
    const age = await chip(page, 'age').boundingBox();
    if (!age) throw new Error('no chip');
    await drag(page, label(page, 'city'), { x: age.x + age.width - 2, y: age.y + age.height / 2 });
    await expect(page.getByTestId('grouping')).toHaveText('age,city');
  });

  test('a chip let go outside the panel is ungrouped', async ({ page }) => {
    const start = await center(label(page, 'age'));
    await drag(page, label(page, 'age'), { x: start.x + 20, y: start.y }, { x: start.x + 20, y: start.y + 220 });
    await expect(page.getByTestId('grouping')).toHaveText('city');
    await expect(chip(page, 'age')).toHaveCount(0);
  });

  test('a 5 px move does not start a chip drag (threshold 6 px)', async ({ page }) => {
    const start = await center(label(page, 'city'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 5, start.y);
    await expect(page.locator('[data-dg-group-chip-preview]')).toHaveCount(0);
    await page.mouse.move(start.x + 14, start.y);
    await expect(page.locator('[data-dg-group-chip-preview]')).toHaveCount(1);
    await page.mouse.up();
    await expect(page.getByTestId('grouping')).toHaveText('city,age');
  });

  test('the chip drag preview is an opaque pill', async ({ page }) => {
    const start = await center(label(page, 'city'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(start.x + i * 3, start.y);
    await expect(page.locator('[data-dg-group-chip-preview]')).toHaveCount(1);
    const look = await previewLook(page);
    await page.mouse.up();
    expect(look).toEqual({ opaque: true, padded: true, onTop: true });
  });
});
