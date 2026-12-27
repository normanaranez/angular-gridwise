import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const { version } = JSON.parse(readFileSync('projects/datagrid/package.json', 'utf8')) as { version: string };

test.use({ reducedMotion: 'reduce' });

// The docs are served as a SPA, so a deep link must boot the app and route straight to the page.
test('a direct load of /getting-started shows the page', async ({ page }) => {
  await page.goto('getting-started');
  await expect(page.getByRole('main').getByRole('heading', { level: 1, name: 'Getting Started' })).toBeVisible();
  await expect(page).toHaveTitle('Getting Started — GridWise Angular Data Grid');
});

test('the header shows the library version from its package.json', async ({ page }) => {
  await page.goto('getting-started');
  await expect(page.getByRole('banner').getByText(`v${version}`, { exact: true })).toBeVisible();
});

test('the table of contents links to the page headings', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('getting-started');
  const toc = page.getByRole('navigation', { name: 'On this page' });
  await toc.getByRole('link', { name: 'Entry points' }).click();
  await expect(page).toHaveURL(/\/getting-started#entry-points$/);
  const heading = page.getByRole('heading', { level: 2, name: 'Entry points' });
  await expect(heading).toBeInViewport();
  // Not hidden under the sticky header.
  const headerBottom = (await page.getByRole('banner').boundingBox())!.y + (await page.getByRole('banner').boundingBox())!.height;
  expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(headerBottom);
});

// GitHub Pages serves the site under /angular-gridwise/; a root-absolute URL (asset, link, fetch) would 404 there.
test('every same-origin request and URL stays under the base path', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const outside: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.origin === origin && !url.pathname.startsWith(new URL(baseURL!).pathname)) outside.push(url.pathname);
  });
  // The header's live counts, answered offline: when GitHub doesn't answer, the network never goes idle.
  await page.route('https://api.npmjs.org/**', (route) => route.fulfill({ json: { downloads: 10 } }));
  await page.route('https://api.github.com/**', (route) => route.fulfill({ json: { stargazers_count: 3 } }));
  await page.goto('getting-started');
  await expect(page.getByRole('heading', { level: 2, name: 'Entry points' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(outside).toEqual([]);
  // And every URL in the page, including ones the browser doesn't fetch here (icons, the manifest, links).
  const urls = await page.$$eval('[href], [src]', (els) =>
    els.map((el) => (el as HTMLAnchorElement).href || (el as HTMLImageElement).src).filter(Boolean),
  );
  const badUrls = urls.filter((u) => new URL(u).origin === origin && !new URL(u).pathname.startsWith(new URL(baseURL!).pathname));
  expect(badUrls).toEqual([]);
});

test('the site root opens the home page under the base path', async ({ page, baseURL }) => {
  await page.goto('');
  await expect(page).toHaveURL(baseURL!);
  await expect(page.getByRole('main').getByRole('heading', { level: 1, name: 'The fast, flexible Angular data grid' })).toBeVisible();
});

test('"Skip to content" moves focus into the page without reloading it', async ({ page }) => {
  await page.goto('getting-started');
  await expect(page.getByRole('heading', { level: 2, name: 'Entry points' })).toBeVisible();
  let loads = 0;
  page.on('load', () => loads++);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  expect(loads).toBe(0);
  await expect(page).toHaveURL(/\/getting-started$/);
});

for (const mode of ['light', 'dark'] as const) {
  test(`getting started has no axe violations in ${mode} mode`, async ({ page }) => {
    await page.addInitScript((m) => localStorage.setItem('docs:mode', m), mode);
    await page.goto('getting-started');
    await expect(page.getByRole('heading', { level: 2, name: 'Entry points' })).toBeVisible();
    await expect(page.locator('html')).toHaveClass(mode === 'dark' ? /dark/ : /^(?!.*dark)/);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
    await page.screenshot({ path: `test-results/docs-shell-${mode}.png`, fullPage: true });
  });
}
