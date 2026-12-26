import { expect, test } from '@playwright/test';

test('a grid fills its container by default, even in a flex row, and width sets it instead', async ({ page }) => {
  await page.goto('getting-started');
  const full = page.getByRole('grid', { name: 'Fills the row' });
  const fixed = page.getByRole('grid', { name: '360 pixels wide' });
  await expect(full.getByRole('row').nth(2)).toBeVisible();
  const rootOf = (grid: typeof full) => grid.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " dg-root ")][1]');

  const row = await rootOf(full).evaluate((el) => ({ root: el.getBoundingClientRect().width, row: el.parentElement!.clientWidth }));
  expect(row.root).toBeGreaterThan(400);
  expect(Math.abs(row.root - row.row)).toBeLessThanOrEqual(1);
  expect(await rootOf(fixed).evaluate((el) => el.getBoundingClientRect().width)).toBe(360);
});

// Angular: `<gw-data-grid>` is an element of its own around the grid, so it has to pass a percentage on.
test('height 100% fills a container that has a height, and a class on the element still sizes the grid', async ({ page }) => {
  await page.goto('getting-started');
  const grid = page.getByRole('grid', { name: 'Fills the row' });
  await expect(grid.getByRole('row').nth(2)).toBeVisible();
  const sizes = await grid.evaluate((el) => {
    const host = el.closest('gw-data-grid') as HTMLElement;
    const root = el.closest('.dg-root') as HTMLElement;
    const row = host.parentElement as HTMLElement;
    // What the grid sets for height="100%".
    row.style.height = '300px';
    row.style.alignItems = 'flex-start'; // else the row stretches the element
    root.style.height = '100%';
    host.style.setProperty('--dg-host-height', '100%');
    const filled = root.getBoundingClientRect().height;
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = '.half { width: 50%; height: 150px; }';
    host.classList.add('half');
    const box = root.getBoundingClientRect();
    return { filled, height: box.height, share: box.width / row.clientWidth };
  });
  expect(sizes.filled).toBe(300);
  expect(sizes.height).toBe(150);
  expect(sizes.share).toBeCloseTo(0.5, 2);
});

test('a grid with a margin still fits its container, in a block and in a flex row', async ({ page }) => {
  await page.goto('getting-started');
  for (const [name, display] of [['Fills the row', 'flex'], ['Fills the row', 'block']] as const) {
    const grid = page.getByRole('grid', { name });
    await expect(grid.getByRole('row').nth(2)).toBeVisible();
    const box = await grid.evaluate((el, d) => {
      const host = el.closest('gw-data-grid') as HTMLElement;
      const row = host.parentElement as HTMLElement;
      row.style.display = d;
      host.style.margin = '0 16px';
      return { grid: (el.closest('.dg-root') as HTMLElement).getBoundingClientRect().width, row: row.clientWidth };
    }, display);
    expect(box.grid, display).toBeCloseTo(box.row - 32, 0);
  }
});
