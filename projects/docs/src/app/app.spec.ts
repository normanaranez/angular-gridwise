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

  it('sends the site root to Getting Started until the home page is ported', async () => {
    await renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Getting Started' });
    expect(TestBed.inject(Location).path()).toBe('/getting-started');
  });

  it('shows "Page not found." for unknown paths, as React does', async () => {
    await renderAt('/features/not-ported-yet');
    const main = await screen.findByRole('main');
    expect(await within(main).findByText('Page not found.')).toBeTruthy();
  });
});
