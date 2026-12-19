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

async function setup() {
  const view = await render(MarkdownPage, {
    providers: [
      provideDocsMarkdown(),
      provideRouter([{ path: 'next', children: [] }, { path: 'page', children: [] }]),
    ],
    inputs: { source: () => Promise.resolve(PAGE) },
  });
  await screen.findByRole('heading', { level: 1, name: 'Title' });
  return view;
}

describe('MarkdownPage', () => {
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
