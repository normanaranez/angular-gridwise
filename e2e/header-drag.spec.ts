// Column drag and drop in a real browser (jsdom has no layout, so CDK can't sort there). React: dnd-kit's PointerSensor
// in HeaderDndContext and SidebarTree; the keyboard drag is covered by tests/components/ColumnDrag.spec.ts.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { leafOrder, previewLook } from './helpers';

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Presses on `from`, moves to each point in steps (CDK sorts on pointer moves, as a real pointer makes them), lets go. */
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

const grid = (page: Page) => page.getByRole('grid', { name: 'People' });
// CDK's placeholder is a clone with the same attributes: pin the real header.
const header = (page: Page, id: string) =>
  grid(page).locator(`[role="columnheader"][data-col-id="${id}"]:not(.cdk-drag-preview):not(.cdk-drag-placeholder)`);
const ORDER = ['firstName', 'lastName', 'age', 'city', 'joined'];

test.describe('column drag', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('__spike/grid');
    await expect(header(page, 'firstName')).toBeVisible();
  });

  test('dragging a header past its sibling reorders the columns', async ({ page }) => {
    const target = await center(header(page, 'lastName'));
    await drag(page, header(page, 'firstName'), { x: target.x + 40, y: target.y });
    await expect.poll(() => leafOrder(grid(page))).toEqual(['lastName', 'firstName', 'age', 'city', 'joined']);
    await expect(page.getByTestId('order')).toHaveText('lastName,firstName,age,city,joined');
  });

  test('a 5 px move does not start a drag (threshold 6 px)', async ({ page }) => {
    const start = await center(header(page, 'firstName'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 5, start.y);
    await expect(page.locator('.cdk-drag-preview')).toHaveCount(0);
    await page.mouse.move(start.x + 12, start.y);
    await expect(page.locator('.cdk-drag-preview')).toHaveCount(1);
    await page.mouse.up();
    await expect.poll(() => leafOrder(grid(page))).toEqual(ORDER);
  });

  // React draws the label pill in a DragOverlay above everything. A preview that is clipped by an overflow ancestor
  // or painted under the grid exists in the DOM but can't be seen, so test what is on top at its centre.
  test('the drag preview is visible on top while dragging', async ({ page }) => {
    const start = await center(header(page, 'firstName'));
    const last = await center(header(page, 'lastName'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(start.x + ((last.x - start.x) * i) / 10, start.y);
    await expect(page.locator('.cdk-drag-preview')).toHaveText('First name');
    const look = await previewLook(page);
    await page.mouse.up();
    expect(look).toEqual({ opaque: true, padded: true, onTop: true });
  });

  test('the drag is locked to the horizontal axis without a group panel', async ({ page }) => {
    const start = await center(header(page, 'firstName'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 10, start.y);
    await page.mouse.move(start.x + 20, start.y + 60);
    const preview = await page.locator('.cdk-drag-preview').boundingBox();
    await page.mouse.up();
    // The preview is the label pill, centred on the header row whatever the pointer's height.
    expect(Math.abs((preview ? preview.y + preview.height / 2 : -100) - start.y)).toBeLessThan(12);
  });

  // React's siblingCollision: dnd-kit's closestCenter among same-parent columns, wherever the pointer is let go.
  test('a header let go over another group lands at its nearest sibling', async ({ page }) => {
    const last = await center(header(page, 'lastName'));
    const age = await center(header(page, 'age'));
    await drag(page, header(page, 'firstName'), { x: last.x + 40, y: last.y }, age);
    await expect.poll(() => leafOrder(grid(page))).toEqual(['lastName', 'firstName', 'age', 'city', 'joined']);
    await expect(page.getByRole('status').filter({ hasText: 'Dropped column First name at Last name.' })).toHaveCount(1);
  });

  // dnd-kit's pointer sensor cancels on Escape; CDK has no such key, so the context listens while a pointer drag runs.
  test('Escape during a pointer drag cancels it', async ({ page }) => {
    const start = await center(header(page, 'firstName'));
    const last = await center(header(page, 'lastName'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(start.x + ((last.x + 40 - start.x) * i) / 10, start.y);
    await page.keyboard.press('Escape');
    // The drag ends on the key, not when the button is let go.
    await expect(page.locator('.cdk-drag-preview')).toHaveCount(0);
    await page.mouse.up();
    await expect.poll(() => leafOrder(grid(page))).toEqual(ORDER);
    await expect(page.getByTestId('order')).toHaveText('');
    await expect(page.getByRole('status').filter({ hasText: 'Drop cancelled.' })).toHaveCount(1);
  });

  // The header drag is locked to the row's axis (React: restrictToHorizontalAxis), so only the pointer's x counts.
  test('a header let go below the header row lands at its nearest sibling', async ({ page }) => {
    const last = await center(header(page, 'lastName'));
    await drag(page, header(page, 'firstName'), { x: last.x + 40, y: last.y }, { x: last.x + 40, y: last.y + 160 });
    await expect.poll(() => leafOrder(grid(page))).toEqual(['lastName', 'firstName', 'age', 'city', 'joined']);
  });

  test('a top-level column dragged onto a group lands beside the group', async ({ page }) => {
    const joined = await center(header(page, 'joined'));
    const details = await center(header(page, 'details'));
    await drag(page, header(page, 'joined'), { x: joined.x - 60, y: joined.y }, { x: details.x - 60, y: joined.y });
    await expect.poll(() => leafOrder(grid(page))).toEqual(['firstName', 'lastName', 'joined', 'age', 'city']);
  });

  test('the sidebar drag preview is an opaque pill', async ({ page }) => {
    const grip = page.getByRole('tabpanel', { name: 'Columns' }).getByRole('button', { name: 'Move First name' });
    const from = await center(grip);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(from.x, from.y + i * 3);
    await expect(page.locator('.cdk-drag-preview')).toHaveText('First name');
    const look = await previewLook(page);
    await page.mouse.up();
    expect(look).toEqual({ opaque: true, padded: true, onTop: true });
  });

  test('dragging a column in the sidebar reorders it', async ({ page }) => {
    const panel = page.getByRole('tabpanel', { name: 'Columns' });
    const item = (label: string) => panel.locator(`li[aria-label="${label}"]:not(.cdk-drag-placeholder)`);
    const below = await item('Last name').boundingBox();
    if (!below) throw new Error('not visible');
    const grip = item('First name').getByRole('button', { name: 'Move First name' });
    const from = await center(grip);
    await drag(page, grip, { x: from.x, y: below.y + below.height - 4 });
    await expect.poll(() => leafOrder(grid(page))).toEqual(['lastName', 'firstName', 'age', 'city', 'joined']);
  });
});
