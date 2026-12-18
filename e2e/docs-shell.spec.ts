import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const { version } = JSON.parse(readFileSync('projects/datagrid/package.json', 'utf8')) as { version: string };

test.use({ reducedMotion: 'reduce' });

// The docs are served as a SPA, so a deep link must boot the app and route straight to the page.
test('a direct load of /getting-started shows the page', async ({ page }) => {
  await page.goto('/getting-started');
  await expect(page.getByRole('main').getByRole('heading', { level: 1, name: 'Getting Started' })).toBeVisible();
  await expect(page).toHaveTitle('GridWise — the fast, flexible Angular data grid');
});

test('the header shows the library version from its package.json', async ({ page }) => {
  await page.goto('/getting-started');
  await expect(page.getByRole('banner').getByText(`v${version}`, { exact: true })).toBeVisible();
});

test('the table of contents links to the page headings', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/getting-started');
  const toc = page.getByRole('navigation', { name: 'On this page' });
  await toc.getByRole('link', { name: 'Entry points' }).click();
  await expect(page).toHaveURL(/\/getting-started#entry-points$/);
  const heading = page.getByRole('heading', { level: 2, name: 'Entry points' });
  await expect(heading).toBeInViewport();
  // Not hidden under the sticky header.
  const headerBottom = (await page.getByRole('banner').boundingBox())!.y + (await page.getByRole('banner').boundingBox())!.height;
  expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(headerBottom);
});

for (const mode of ['light', 'dark'] as const) {
  test(`getting started has no axe violations in ${mode} mode`, async ({ page }) => {
    await page.addInitScript((m) => localStorage.setItem('docs:mode', m), mode);
    await page.goto('/getting-started');
    await expect(page.getByRole('heading', { level: 2, name: 'Entry points' })).toBeVisible();
    await expect(page.locator('html')).toHaveClass(mode === 'dark' ? /dark/ : /^(?!.*dark)/);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
    await page.screenshot({ path: `test-results/docs-shell-${mode}.png`, fullPage: true });
  });
}
