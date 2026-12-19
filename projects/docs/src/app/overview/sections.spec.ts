import { render, screen, fireEvent } from '@testing-library/angular';
import { Bento } from './bento';
import { CodeToResult } from './code-to-result';
import { ThemeDemo, VirtualDemo } from './mini-demos';
import { PerfShowcase } from './perf-showcase';

afterEach(() => vi.unstubAllGlobals());

it('the performance showcase loads 10K rows and reports a render time', async () => {
  await render(PerfShowcase);
  expect(screen.getByText('No rows yet')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Load 10K rows' }));
  expect(await screen.findByRole('grid', { name: 'Performance test grid' }, { timeout: 5000 })).toBeTruthy();
  expect(await screen.findByText(/^\d+ ms$/, {}, { timeout: 5000 })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Load 10K rows' }).getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByText('10,000')).toBeTruthy();
});

it('the code panel shows the QuickStart file next to the grid it renders', async () => {
  await render(CodeToResult);
  expect(screen.getByText('quick-start.ts')).toBeTruthy();
  expect(await screen.findByText(/gw-ex-quick-start/, {}, { timeout: 5000 })).toBeTruthy();
  expect(await screen.findByRole('grid')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Full guide' }).getAttribute('href')).toBe('/getting-started');
});

it('the virtualization card counts the rows in the DOM out of 100,000', async () => {
  await render(VirtualDemo);
  expect(await screen.findByRole('grid', { name: '100,000 orders' })).toBeTruthy();
  expect(screen.getByText('100,000')).toBeTruthy();
  expect(screen.getByText(/rows in the DOM out of/)).toBeTruthy();
});

it('the theme card switches the grid to the chosen preset', async () => {
  const { fixture } = await render(ThemeDemo);
  const group = screen.getByRole('group', { name: 'Grid theme' });
  expect(group.querySelectorAll('button').length).toBe(7);
  fireEvent.click(screen.getByRole('button', { name: 'Ant Design' }));
  await fixture.whenStable();
  expect(screen.getByRole('button', { name: 'Ant Design' }).getAttribute('aria-pressed')).toBe('true');
  expect(await screen.findByRole('grid', { name: 'Grid with the Ant Design theme' })).toBeTruthy();
});

it('the bento cards link to their pages and show this package\'s measured sizes', async () => {
  vi.stubGlobal('IntersectionObserver', class {
      observe() {
        // never reports: the sections stay placeholders
      }
      disconnect() {
        // nothing to stop
      }
    });
  await render(Bento);
  expect(screen.getByRole('link', { name: '100,000 rows, smooth' }).getAttribute('href')).toBe('/features/virtualization');
  expect(screen.getByText('Every feature').parentElement?.textContent).toContain('138.1 kB');
  expect(screen.getByText(/Angular excluded/)).toBeTruthy();
});
