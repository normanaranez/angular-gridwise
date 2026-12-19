import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { DocsSettings } from '../settings/docs-settings';
import { Example } from './example';

async function setup(name: string) {
  const view = await render(Example, { inputs: { name } });
  return { ...view, settings: view.fixture.debugElement.injector.get(DocsSettings) };
}

describe('gw-example', () => {
  it('renders the example in a titled section with its file name', async () => {
    await setup('BasicGrid');
    const section = screen.getByRole('region', { name: 'BasicGrid' });
    expect(within(section).getByText('basic-grid.ts')).toBeInTheDocument();
    expect(within(section).getByRole('tab', { name: 'preview' })).toHaveAttribute('aria-selected', 'true');
    expect(await within(section).findByRole('grid')).toBeInTheDocument();
  });

  it('the Code tab shows the example source and Copy copies it', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await setup('BasicGrid');
    await user.click(screen.getByRole('tab', { name: 'code' }));
    expect(screen.getByRole('tab', { name: 'code' })).toHaveAttribute('aria-selected', 'true');
    // Prism splits the source into token spans; the code element holds it whole.
    const code = () => document.querySelector('section code')?.textContent ?? '';
    await waitFor(() => expect(code()).toContain('export class BasicGrid'));
    expect(code()).toContain("selector: 'gw-ex-basic-grid'");
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('export class BasicGrid'));
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('an unknown name says so', async () => {
    await setup('Nope');
    expect(screen.getByText('Unknown example “Nope”.')).toBeInTheDocument();
  });

  it('the preview takes the docs direction and grid theme', async () => {
    const { settings, fixture } = await setup('BasicGrid');
    settings.dir.set('rtl');
    settings.themeName.set('material');
    await fixture.whenStable();
    const grid = await screen.findByRole('grid');
    expect(grid.closest('[dir]')).toHaveAttribute('dir', 'rtl');
    await waitFor(() => expect(grid.closest('[data-dg-theme]')).toHaveAttribute('data-dg-theme', 'material'));
  });
});
