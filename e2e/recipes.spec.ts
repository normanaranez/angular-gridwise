import { expect, test } from '@playwright/test';
import { header, openExample } from './helpers';

// Angular-only: React's recipe passes `preventScrollReset`; the router must not jump to the top on each sort.
test('sorting in the URL recipe keeps the page where it is and writes the sort to the URL', async ({ page }) => {
  const grid = await openExample(page, 'recipes', 'UrlState');
  await grid.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 120));
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);
  await header(grid, 'age').click({ position: { x: 12, y: 12 } });
  await expect(page).toHaveURL(/sort=/);
  // The router scrolls after the navigation settles: give it two frames to do so.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});
