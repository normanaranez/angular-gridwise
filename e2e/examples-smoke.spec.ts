// Angular-only: every ported docs page renders each of its live examples without console errors.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const root = fileURLToPath(new URL('../projects/docs/src/pages', import.meta.url));
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const pages = walk(root)
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ slug: relative(root, f).replace(/\.md$/, ''), examples: [...readFileSync(f, 'utf8').matchAll(/<gw-example name="([A-Za-z0-9]+)"(?: title="([^"]*)")?><\/gw-example>/g)].map((m) => m[2] ?? m[1]!) }))
  .filter((p) => p.examples.length > 0);

for (const { slug, examples } of pages) {
  test(`${slug} renders ${examples.join(', ')} without console errors`, async ({ page }) => {
    // The header's npm and GitHub counts are live requests (the package isn't on npm before its first release).
    await page.route('https://api.npmjs.org/**', (r) => r.fulfill({ json: { downloads: 0 } }));
    await page.route('https://api.github.com/**', (r) => r.fulfill({ json: { stargazers_count: 0 } }));
    const errors: string[] = [];
    // GitHub Pages answers a deep link with 404.html and a 404 status (e2e/pages-server.mjs does the same); that one
    // response is expected. Any other failed request or console error is a finding.
    const isDeepLink404 = (url: string | undefined) => url === page.url();
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      if (m.text().startsWith('Failed to load resource') && isDeepLink404(m.location().url)) return;
      errors.push(`${m.text()} @ ${m.location().url}`);
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => r.status() >= 400 && r.request().resourceType() !== 'document' && errors.push(`${r.status()} ${r.url()}`));
    await page.goto(slug);
    for (const name of examples) {
      const section = page.locator('section', { has: page.getByRole('heading', { name, exact: true }) });
      await expect(section, name).toBeVisible();
      await expect(section.getByRole('status', { name: 'Loading example' }), name).toHaveCount(0, { timeout: 15_000 });
    }
    expect(errors).toEqual([]);
  });
}

// Root-path links in the Markdown are written under the deploy base, so a new tab or a copied link stays on the site.
test('page links carry the deploy base', async ({ page }) => {
  await page.goto('features/toolbar');
  const link = page.locator('article a[href*="features/external-controls"]').first();
  await expect(link).toHaveAttribute('href', '/angular-gridwise/features/external-controls');
});

test('the inputs page shows the generated table', async ({ page }) => {
  await page.goto('api/props');
  const table = page.getByRole('table', { name: 'DataGridInputs' });
  await expect(table.getByRole('row', { name: /^columns \*/ })).toBeVisible();
  await expect(page.getByRole('table', { name: 'DataGridInputs' }).getByRole('row', { name: /^onSortChange/ })).toHaveCount(0);
});
