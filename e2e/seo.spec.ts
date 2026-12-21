import { expect, test } from '@playwright/test';

// GitHub Pages serves an SPA's deep links through 404.html (HTTP 404, never indexed), so the build writes one HTML
// file per route with its own head (scripts/seo-pages.mjs). Pages serves `features/sorting.html` at
// `/features/sorting` with status 200; e2e/pages-server.mjs does the same.

const SITE = 'https://normanaranez.github.io/angular-gridwise/';

test('each route has its own built HTML with title, description and canonical URL', async ({ request }) => {
  const res = await request.get('features/sorting.html');
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).toContain('<title>Sorting — GridWise Angular Data Grid</title>');
  expect(html).toMatch(/<meta name="description" content="Click a header [^"]*sort ascending/);
  expect(html).toContain(`<link rel="canonical" href="${SITE}features/sorting" />`);
  expect(html).toContain('<meta property="og:title" content="Sorting — GridWise Angular Data Grid" />');
  expect(html.match(/<title>/g)).toHaveLength(1);
  expect(html.match(/<meta name="description"/g)).toHaveLength(1);
});

test('a deep link answers 200 with its own page, not the 404 fallback', async ({ request }) => {
  const res = await request.get('features/tree-data');
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain('<title>Tree Data — GridWise Angular Data Grid</title>');
});

test('the home page keeps the site title and gets a canonical URL', async ({ request }) => {
  const html = await (await request.get('index.html')).text();
  expect(html).toContain('<title>GridWise — the fast, flexible Angular data grid</title>');
  expect(html).toContain(`<link rel="canonical" href="${SITE}" />`);
});

test('sitemap.xml lists every docs page', async ({ request }) => {
  const res = await request.get('sitemap.xml');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).not.toContain('text/html');
  const xml = await res.text();
  expect(xml).toContain(`<loc>${SITE}</loc>`);
  expect(xml).toContain(`<loc>${SITE}api/props</loc>`);
  expect(xml).toContain(`<loc>${SITE}features/tree-data</loc>`);
  expect(xml.match(/<url>/g)!.length).toBeGreaterThan(40);
});

test('the 404 fallback page is kept out of search results', async ({ request }) => {
  const res = await request.get('no-such-page');
  expect(res.status()).toBe(404);
  expect(await res.text()).toContain('<meta name="robots" content="noindex" />');
});

test('the tab title follows client-side navigation', async ({ page }) => {
  await page.goto('');
  await expect(page).toHaveTitle('GridWise — the fast, flexible Angular data grid');
  await page.goto('getting-started');
  await expect(page).toHaveTitle('Getting Started — GridWise Angular Data Grid');
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Tree Data' }).click();
  await expect(page).toHaveTitle('Tree Data — GridWise Angular Data Grid');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}features/tree-data`);
});

test('a link to a route’s .html file opens the route', async ({ page }) => {
  await page.goto('features/sorting.html');
  await expect(page).toHaveURL(/\/angular-gridwise\/features\/sorting$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sorting' })).toBeVisible();
});
