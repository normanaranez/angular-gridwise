#!/usr/bin/env node
/**
 * Build-time SEO for the docs, run by `pnpm build` after `ng build docs`. GitHub Pages serves a single-page app's
 * deep links through 404.html, so every page but the home page would answer with HTTP 404 and never be indexed.
 * This writes one HTML file per route instead (`features/sorting.html`, which Pages serves at `/features/sorting`
 * with status 200), each with its own title, description, canonical URL and Open Graph tags, plus a sitemap.xml and
 * a noindex 404.html for unknown URLs. `scripts/prerender.mjs` then puts each page's rendered content into its file.
 *
 * React's docs do this in a Vite plugin (apps/docs/scripts/seo-pages.ts); the Angular CLI has no plugin hook.
 *
 * usage: node scripts/seo-pages.mjs [outDir]   (default dist/docs/browser; the site URL is the package homepage)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
// Node strips the types of this plain TypeScript module, so the docs app and the build share one list of pages.
import { allPages, pageTitle } from '../projects/docs/src/app/nav.ts';

const pagesDir = fileURLToPath(new URL('../projects/docs/src/pages/', import.meta.url));
const SITE_HEAD = /<title>[\s\S]*?<meta name="description"[^>]*>/;
const MARKER = 'data-seo-pages';

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Markdown inline text as plain text: links keep their text, inline code keeps its content, HTML tags go. */
export function plainText(markdown) {
  return markdown
    .split(/(`[^`]*`)/)
    .map((part, i) =>
      i % 2
        ? part.slice(1, -1)
        : part
            .replace(/!?\[([^\]]+)\]\([^)]*\)/g, '$1')
            .replace(/<[^>]+>/g, '')
            .replace(/\*\*|__|(?<!\w)[*_](?!\s)|(?<!\s)[*_](?!\w)/g, ''),
    )
    .join('')
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A page's opening prose, as plain text cut to fit a search snippet: the first paragraph, joined by what follows it
 * (often the list it introduces) while short. The home page (`''`) has no Markdown and takes `fallback`.
 */
export function describePage(slug, fallback) {
  if (slug === '') return fallback;
  let source;
  try {
    source = readFileSync(resolve(pagesDir, `${slug}.md`), 'utf8');
  } catch {
    throw new Error(`seo-pages: the nav page "${slug}" has no Markdown file (projects/docs/src/pages/${slug}.md)`);
  }
  // Fenced code can contain blank lines, which would split it into blocks that look like prose.
  const blocks = source
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, '')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && !/^(#|<|\||>)/.test(block));
  let text = '';
  for (const block of blocks) {
    text = text ? `${text} ${plainText(block)}` : plainText(block);
    if (text.length >= 120 && !text.endsWith(':')) break;
  }
  if (!text) return fallback;
  if (text.length <= 160) return text;
  return `${text.slice(0, 157).replace(/[\s,;:]+\S*$/, '')}…`;
}

function headFor(page, url, description, image) {
  const title = escapeHtml(pageTitle(page));
  const desc = escapeHtml(description);
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${desc}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="GridWise" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${desc}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:card" content="summary" />`,
  ].join('\n    ');
}

/** `siteUrl` is the deployed docs root with a trailing slash, e.g. https://example.github.io/repo/. */
export function writeSeoPages({ outDir, siteUrl }) {
  const template = readFileSync(resolve(outDir, 'index.html'), 'utf8');
  // index.html is rewritten below, so a second run would read a page's head instead of the site's.
  if (template.includes(MARKER)) throw new Error(`seo-pages: ${outDir} was already processed; rebuild the docs first`);
  if (!SITE_HEAD.test(template)) throw new Error('seo-pages: index.html is missing its <title> and description');
  const siteDescription = template.match(/<meta name="description" content="([^"]*)"/)[1];
  const image = `${siteUrl}logo_with_name.png`;
  const marked = template.replace(/<html\b/, `<html ${MARKER}`);

  const urls = [];
  for (const page of allPages) {
    const url = siteUrl + page.slug;
    urls.push(url);
    const head = headFor(page, url, page.description ?? describePage(page.slug, siteDescription), image);
    const html = marked.replace(SITE_HEAD, () => head); // a function, so a `$` in a description stays literal
    const file = resolve(outDir, page.slug ? `${page.slug}.html` : 'index.html');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }

  // Unknown URLs still load the app (which shows "Page not found") but stay out of the index.
  writeFileSync(resolve(outDir, '404.html'), marked.replace(/<meta charset[^>]*>/, '$&\n    <meta name="robots" content="noindex" />'));

  const today = new Date().toISOString().slice(0, 10);
  writeFileSync(
    resolve(outDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${escapeHtml(u)}</loc><lastmod>${today}</lastmod></url>`)
      .join('\n')}\n</urlset>\n`,
  );
  return urls.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const { homepage } = JSON.parse(readFileSync(resolve(root, 'projects/datagrid/package.json'), 'utf8'));
  const outDir = resolve(root, process.argv[2] ?? 'dist/docs/browser');
  const count = writeSeoPages({ outDir, siteUrl: homepage.replace(/\/?$/, '/') });
  console.log(`seo-pages: wrote ${count} pages, sitemap.xml and 404.html to ${outDir}`);
}
