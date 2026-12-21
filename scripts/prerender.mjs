#!/usr/bin/env node
/**
 * Puts each docs page's rendered content into its built HTML file, so search engines and link previews see the text
 * without running JavaScript. Run after `pnpm build` (which writes one HTML file per route, scripts/seo-pages.mjs),
 * with the same DOCS_BASE. The app doesn't hydrate: Angular clears <gw-root> and renders the page again, so the
 * snapshot never has to match its output exactly (see main.ts for why that doesn't flash an empty page).
 *
 * Uses Playwright's Chromium: `pnpm exec playwright install chromium` first.
 *
 * usage: DOCS_BASE=/angular-gridwise/ node scripts/prerender.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { pagesServer } from '../e2e/pages-server.mjs';
import { allPages } from '../projects/docs/src/app/nav.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(root, 'dist/docs/browser');
const base = process.env.DOCS_BASE ?? '/';
const emptyRoot = '<gw-root></gw-root>';

const server = pagesServer(dist, base);
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const snapshots = new Map();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
  // Live npm/GitHub counts in the header would be frozen at deploy time; leave them out of the snapshot.
  await context.route((url) => url.origin !== origin, (route) => route.abort());
  for (const page of allPages) {
    const tab = await context.newPage();
    const res = await tab.goto(`${origin}${base}${page.slug}`, { waitUntil: 'networkidle' });
    if (res?.status() !== 200) throw new Error(`prerender: /${page.slug} answered ${res?.status()}`);
    await tab.locator('#content h1').first().waitFor();
    await tab.getByRole('status', { name: 'Loading example' }).first().waitFor({ state: 'detached', timeout: 15_000 }).catch(() => undefined);
    const html = await tab.locator('gw-root').evaluate((el) => {
      const copy = el.cloneNode(true);
      // Sections fade in when scrolled to; without JavaScript they must simply be there.
      for (const r of copy.querySelectorAll('.gw-reveal')) r.classList.add('is-visible');
      // The page's fade-in would hold back its first paint (and Largest Contentful Paint); the snapshot shows at once.
      for (const p of copy.querySelectorAll('.gw-page-in')) p.classList.remove('gw-page-in');
      return copy.innerHTML;
    });
    if (!html.includes('id="content"')) throw new Error(`prerender: /${page.slug} rendered no content`);
    snapshots.set(page.slug, html);
    await tab.close();
  }
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}

// Written only after every page rendered, so the server never served a half-written site.
for (const [slug, html] of snapshots) {
  const file = resolve(dist, slug ? `${slug}.html` : 'index.html');
  const page = readFileSync(file, 'utf8');
  if (!page.includes(emptyRoot)) throw new Error(`prerender: ${file} has no empty <gw-root> (prerendered twice?)`);
  // A function replacement, so a `$&` or `$1` in the page's text stays literal.
  writeFileSync(file, page.replace(emptyRoot, () => `<gw-root>${html}</gw-root>`));
}
console.log(`prerendered ${snapshots.size} pages`);
