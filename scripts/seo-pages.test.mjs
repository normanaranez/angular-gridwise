// The docs build writes one HTML file per route, a sitemap and a noindex 404 page (scripts/seo-pages.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describePage, plainText, writeSeoPages } from './seo-pages.mjs';

const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <base href="/angular-gridwise/" />
    <title>GridWise — the fast, flexible Angular data grid</title>
    <meta name="description" content="Site description." />
  </head>
  <body>
    <gw-root></gw-root>
  </body>
</html>
`;

function build() {
  const outDir = mkdtempSync(join(tmpdir(), 'seo-pages-'));
  writeFileSync(join(outDir, 'index.html'), TEMPLATE);
  writeSeoPages({ outDir, siteUrl: 'https://example.github.io/angular-gridwise/' });
  return outDir;
}

test('plainText keeps link and code text and drops markup', () => {
  assert.equal(plainText('Press <kbd>Enter</kbd> on a [header](/x) or set `meta.sortable`, **bold**.'), 'Press Enter on a header or set meta.sortable, bold.');
});

test("a page's description is its opening prose, cut to a search snippet", () => {
  const sorting = describePage('features/sorting', 'fallback');
  assert.match(sorting, /^Click a header \(or press Enter on it\) to sort ascending/);
  assert.ok(sorting.length <= 160, sorting);
  // Getting Started opens with a heading and a code block; the prose after them is the description.
  assert.match(describePage('getting-started', 'fallback'), /^ng add installs the package/);
  assert.equal(describePage('', 'fallback'), 'fallback');
});

test('every nav page has a Markdown file to describe', () => {
  assert.throws(() => describePage('features/no-such-page', 'fallback'), /no Markdown file/);
});

test('writes one HTML file per route with its own head', () => {
  const out = build();
  try {
    const html = readFileSync(join(out, 'features/sorting.html'), 'utf8');
    assert.match(html, /<title>Sorting — GridWise Angular Data Grid<\/title>/);
    assert.match(html, /<link rel="canonical" href="https:\/\/example\.github\.io\/angular-gridwise\/features\/sorting" \/>/);
    assert.match(html, /<meta property="og:image" content="https:\/\/example\.github\.io\/angular-gridwise\/logo_with_name\.png" \/>/);
    assert.equal(html.match(/<title>/g).length, 1);
    assert.equal(html.match(/<meta name="description"/g).length, 1);
    assert.ok(html.includes('<base href="/angular-gridwise/" />') && html.includes('<gw-root></gw-root>'));
    const home = readFileSync(join(out, 'index.html'), 'utf8');
    assert.match(home, /<title>GridWise — the fast, flexible Angular data grid<\/title>/);
    assert.match(home, /<meta name="description" content="Site description." \/>/);
    assert.match(home, /<link rel="canonical" href="https:\/\/example\.github\.io\/angular-gridwise\/" \/>/);
  } finally {
    rmSync(out, { recursive: true });
  }
});

test('writes a sitemap of every page and a noindex 404 page', () => {
  const out = build();
  try {
    const xml = readFileSync(join(out, 'sitemap.xml'), 'utf8');
    assert.ok(xml.includes('<loc>https://example.github.io/angular-gridwise/</loc>'));
    assert.ok(xml.includes('<loc>https://example.github.io/angular-gridwise/api/props</loc>'));
    assert.ok(xml.match(/<url>/g).length > 40);
    const notFound = readFileSync(join(out, '404.html'), 'utf8');
    assert.ok(notFound.includes('<meta name="robots" content="noindex" />'));
    assert.ok(!notFound.includes('rel="canonical"'));
  } finally {
    rmSync(out, { recursive: true });
  }
});

test('refuses to run twice on the same output', () => {
  const out = build();
  try {
    assert.ok(existsSync(join(out, 'features/tree-data.html')));
    assert.throws(() => writeSeoPages({ outDir: out, siteUrl: 'https://example.github.io/angular-gridwise/' }), /already/);
  } finally {
    rmSync(out, { recursive: true });
  }
});
