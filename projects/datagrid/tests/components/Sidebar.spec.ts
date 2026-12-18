import { fireEvent, screen, within } from '@testing-library/dom';
import { describe, expect, it } from 'vitest';
import { renderGrid } from '../helpers/renderGrid';
import { flatColumns, makePeople, type Person } from '../fixtures';

describe('sidebar (Angular)', () => {
  // A [value] binding skips '' → '' when no render ran between typing and the reset (CLAUDE.md lessons).
  it('saving a view right after typing its name empties the name box', async () => {
    const { fixture } = await renderGrid<Person>({
      columns: flatColumns,
      data: makePeople(5),
      getRowId: (r) => r.id,
      sidebar: { views: true, defaultTab: 'views' },
      initialConfig: { sidebarOpen: true },
    });
    const panel = within(screen.getByRole('tabpanel', { name: 'Views' }));
    const name = panel.getByRole('textbox', { name: 'View name' });
    fireEvent.input(name, { target: { value: 'Mine' } });
    fireEvent.click(panel.getByRole('button', { name: 'Save as new view' }));
    await fixture.whenStable();
    expect(within(panel.getByRole('list', { name: 'Views' })).getByRole('button', { name: /^Mine/ })).toBeInTheDocument();
    expect(name).toHaveValue('');
  });
});
