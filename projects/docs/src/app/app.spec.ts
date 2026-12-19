import { provideLocationMocks } from '@angular/common/testing';
import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import { App } from './app';
import { appConfig } from './app.config';

async function renderAt(url: string) {
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
  return render(App, { providers: [...appConfig.providers, provideLocationMocks()], initialRoute: url });
}

describe('docs app', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('renders a page by its slug inside the docs layout', async () => {
    await renderAt('/getting-started');
    const main = await screen.findByRole('main');
    expect(await within(main).findByRole('heading', { level: 1, name: 'Getting Started' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Documentation' })).toBeTruthy();
  });

  it('shows the home page at the site root, full width with no docs sidebar', async () => {
    // The landing sections mount only near the viewport; keep them as placeholders here.
    vi.stubGlobal('IntersectionObserver', class {
      observe() {
        // never reports: the sections stay placeholders
      }
      disconnect() {
        // nothing to stop
      }
    });
    await renderAt('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'The fast, flexible Angular data grid' }, { timeout: 10_000 })).toBeTruthy();
    expect(TestBed.inject(Location).path()).toBe('/');
    expect(screen.getByRole('link', { name: 'Get started' }).getAttribute('href')).toBe('/getting-started');
    expect(screen.getByRole('link', { name: 'Try the playground' }).getAttribute('href')).toBe('/playground');
    expect(screen.queryByRole('navigation', { name: 'Documentation' })).toBeNull();
    // Wait for the hero grid, so its lazy chunk doesn't load after the test environment is gone.
    expect(await screen.findByRole('grid', { name: 'Live market prices (mock data)' }, { timeout: 10_000 })).toBeTruthy();
  });

  it('shows "Page not found." for unknown paths, as React does', async () => {
    await renderAt('/features/not-ported-yet');
    const main = await screen.findByRole('main');
    expect(await within(main).findByText('Page not found.')).toBeTruthy();
  });
});
