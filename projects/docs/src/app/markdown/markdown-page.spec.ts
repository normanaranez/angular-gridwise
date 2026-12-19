import { APP_BASE_HREF, LocationStrategy, PathLocationStrategy } from '@angular/common';
import { provideRouter, Router } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { PageHeadings } from '../layout/page-headings';
import { MarkdownPage } from './markdown-page';
import { provideDocsMarkdown } from './provide-docs-markdown';

const PAGE = `# Title

## First part

Go to [the next page](/next), [GitHub](https://github.com) or [the detail](#detail).

<gw-example name="BasicGrid"></gw-example>

### Detail

\`\`\`html
<gw-example name="BasicGrid"></gw-example>
\`\`\`
`;

async function setup(base = '/') {
  const view = await render(MarkdownPage, {
    providers: [
      { provide: APP_BASE_HREF, useValue: base },
      // The app's strategy (TestBed's default is a mock that ignores the base).
      { provide: LocationStrategy, useClass: PathLocationStrategy },
      provideDocsMarkdown(),
      provideRouter([{ path: 'next', children: [] }, { path: 'page', children: [] }]),
    ],
    inputs: { source: () => Promise.resolve(PAGE) },
  });
  await screen.findByRole('heading', { level: 1, name: 'Title' });
  // Let the example's lazy chunks finish loading: a test that ends first leaves an import running after Vitest tears
  // the environment down, which fails the run on slower machines (CI).
  await screen.findByRole('grid', {}, { timeout: 10_000 });
  return view;
}

describe('MarkdownPage', () => {
  // React maps '/…' links to <Link to>, which adds the basename; a raw '/next' under /angular-gridwise/ leaves the
  // site in a new tab or a copied link.
  it('writes internal links under the deploy base, and still routes a click', async () => {
    await setup('/angular-gridwise/');
    const link = await screen.findByRole('link', { name: 'the next page' });
    await vi.waitFor(() => expect(link.getAttribute('href')).toBe('/angular-gridwise/next'));
    expect(screen.getByRole('link', { name: 'GitHub' }).getAttribute('href')).toBe('https://github.com');
    await userEvent.setup().click(link);
    await vi.waitFor(() => expect(TestBedRouter().url).toBe('/next'));
  });

  it('keeps in-page anchors on the current page (a bare #id would resolve against <base href>)', async () => {
    await setup();
    const router = TestBedRouter();
    await router.navigateByUrl('/page');
    await userEvent.setup().click(screen.getByRole('link', { name: 'the detail' }));
    await vi.waitFor(() => expect(router.url).toBe('/page#detail'));
  });

  it('renders headings with GitHub-style ids', async () => {
    await setup();
    expect(screen.getByRole('heading', { level: 2, name: 'First part' }).id).toBe('first-part');
    expect((await screen.findByRole('heading', { level: 3, name: 'Detail' })).id).toBe('detail');
  });

  it('puts a live example where its marker is, and leaves markers in code as code', async () => {
    await setup();
    expect(await screen.findByRole('region', { name: 'BasicGrid' })).toBeTruthy();
    const code = document.querySelector('pre code');
    expect(code?.textContent).toContain('<gw-example name="BasicGrid"></gw-example>');
    expect(screen.getAllByRole('region', { name: 'BasicGrid' })).toHaveLength(1);
  });

  // React's table of contents lists every h2/h3 with an id in the article, example titles included.
  it('feeds the table of contents once every chunk has rendered', async () => {
    await setup();
    const headings = TestBedHeadings();
    await vi.waitFor(() =>
      expect(headings.headings().map((h) => h.id)).toEqual(['first-part', 'basicgrid', 'detail']),
    );
  });

  it('opens internal links with the router and leaves external ones alone', async () => {
    await setup();
    const router = TestBedRouter();
    await userEvent.setup().click(screen.getByRole('link', { name: 'the next page' }));
    await vi.waitFor(() => expect(router.url).toBe('/next'));
    expect(screen.getByRole('link', { name: 'GitHub' }).getAttribute('href')).toBe('https://github.com');
  });
});

import { TestBed } from '@angular/core/testing';
const TestBedHeadings = () => TestBed.inject(PageHeadings);
const TestBedRouter = () => TestBed.inject(Router);
