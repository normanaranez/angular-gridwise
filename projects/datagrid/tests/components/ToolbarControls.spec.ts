import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { describe, expect, it } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGridProps } from '../../src/lib/types'; // Angular
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render<Person>({ columns: flatColumns, data: makePeople(5), getRowId: (r) => r.id, ...props });

const toolbar = () => screen.getByRole('toolbar');

describe('toolbarControls', () => {
  it('shows only the search box by default', async () => {
    await renderGrid();
    const bar = within(toolbar());
    expect(bar.getByRole('searchbox')).toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Redo' })).not.toBeInTheDocument();
    expect(bar.queryByRole('combobox', { name: 'Density' })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: /Export/ })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Toggle sidebar' })).not.toBeInTheDocument();
  });

  it('shows each control that is turned on', async () => {
    await renderGrid({ toolbarControls: { undoRedo: true, density: true, export: true, shortcuts: true } });
    const bar = within(toolbar());
    expect(bar.getByRole('searchbox')).toBeInTheDocument();
    expect(bar.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    expect(bar.getByRole('button', { name: 'Redo' })).toBeInTheDocument();
    expect(bar.getByRole('combobox', { name: 'Density' })).toBeInTheDocument();
    expect(bar.getByRole('button', { name: /Export/ })).toBeInTheDocument();
    expect(bar.getByRole('button', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
  });

  it('hides the search box when search is off', async () => {
    await renderGrid({ toolbarControls: { search: false, density: true } });
    const bar = within(toolbar());
    expect(bar.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(bar.getByRole('combobox', { name: 'Density' })).toBeInTheDocument();
  });

  it('the deprecated sidebarToggle adds no button: the sidebar has its own buttons', async () => {
    await renderGrid({ toolbarControls: { sidebarToggle: true } });
    expect(within(toolbar()).queryByRole('button', { name: 'Toggle sidebar' })).not.toBeInTheDocument();
  });

  it('the export shortcut still opens the export menu when its button is hidden', async () => {
    const { fixture } = await renderGrid(); // Angular
    const grid = screen.getByRole('grid');
    const cell = within(grid).getAllByRole('gridcell')[0]!;
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    await fixture.whenStable(); // Angular: React's act()
    fireEvent.keyDown(grid, { key: 'e', ctrlKey: true });
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Export' })).toBeInTheDocument());
  });
});
