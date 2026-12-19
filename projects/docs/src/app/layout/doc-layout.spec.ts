import { hasPage } from '../pages';
import { allPages } from '../nav';
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, inject } from '@angular/core';
import { provideRouter } from '@angular/router';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { DocLayout } from './doc-layout';
import { PageHeadings } from './page-headings';

@Component({
  selector: 'gw-fake-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Getting Started</h1><h2 id="install">Install</h2><h3 id="styles">Styles</h3><h2 id="usage">Usage</h2>`,
})
class FakePage {
  constructor() {
    const el = inject(ElementRef<HTMLElement>);
    const headings = inject(PageHeadings);
    afterNextRender(() => headings.scan(el.nativeElement));
  }
}

async function setup() {
  // RepoLinks fetches npm/GitHub stats; keep tests offline.
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
  sessionStorage.clear();
  localStorage.clear();
  document.documentElement.classList.remove('dark');
  return render(DocLayout, {
    providers: [provideRouter([{ path: 'getting-started', component: FakePage }])],
    initialRoute: '/getting-started',
  });
}

describe('DocLayout', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lists only pages that exist in the sidebar', async () => {
    await setup();
    const sidebar = await screen.findByRole('navigation', { name: 'Documentation' });
    const links = within(sidebar).getAllByRole('link').map((a) => a.textContent?.replace(/\s+/g, ' ').trim());
    // Nav order, only the slugs with a page (the Overview is the home route, not a Markdown page).
    // Advanced pages carry a badge after the title.
    expect(links).toEqual(allPages.filter((p) => hasPage(p.slug)).map((p) => (p.advanced ? `${p.title} Advanced` : p.title)));
    expect(links[0]).toBe('Overview');
    expect(links).toContain('Getting Started');
    expect(links).toContain('Playground');
  });

  it('builds the table of contents from the page headings', async () => {
    await setup();
    const toc = await screen.findByRole('navigation', { name: 'On this page' });
    const links = within(toc).getAllByRole('link');
    expect(links.map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
      // Path + fragment: a bare '#id' would resolve against <base href> and leave the page.
      ['Install', '/getting-started#install'],
      ['Styles', '/getting-started#styles'],
      ['Usage', '/getting-started#usage'],
    ]);
  });

  it('cycles the colour theme system → light → dark and remembers it', async () => {
    await setup();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Color theme: system' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Color theme: light' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('docs:mode')).toBe('dark');
    expect(screen.getByRole('button', { name: 'Color theme: dark' })).toBeTruthy();
  });

  // Under <base href>, href="#content" would load the site root instead; the link must move focus in place.
  it('"Skip to content" moves focus to the main content without navigating', async () => {
    await setup();
    const link = screen.getByRole('link', { name: 'Skip to content' });
    const notCancelled = fireEvent.click(link);
    expect(notCancelled).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole('main'));
  });

  // The site deploys from master before the first release; following the install steps would hit an npm 404.
  it('says the package is not on npm yet while it is private', async () => {
    await setup();
    const note = screen.getByRole('note');
    expect(note.textContent).toMatch(/not on npm yet/);
    expect(within(note).getByRole('link', { name: '@gridwise/react' }).getAttribute('href')).toBe(
      'https://github.com/normanaranez/react-gridwise',
    );
  });

  it('shows the library version in the header', async () => {
    await setup();
    expect(screen.getByText(/^v\d+\.\d+\.\d+$/)).toBeTruthy();
  });
});
