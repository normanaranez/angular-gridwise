import { screen, waitFor, within } from '@testing-library/dom'; // Angular
import { describe, expect, it } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps } from '../../src/lib/types'; // Angular
import { flatColumns, makePeople, type Person } from '../fixtures';

const people = makePeople(5);
// Angular: the ref is the component instance; `fixture` stands in for act().
const renderGrid = async (props: Partial<DataGridProps<Person>> = {}) => {
  const ref: { current: DataGrid<Person> | null } = { current: null };
  const utils = await render<Person>({ columns: flatColumns, data: people, getRowId: (r) => r.id, ...props }, { ref });
  return { ref, ...utils };
};
const dataRows = () => screen.getAllByRole('row').filter((r) => r.hasAttribute('data-row-id'));

describe('external controls', () => {
  it('ref.setSearch filters the rows, and the toolbar search box shows the text', async () => {
    const { ref, fixture } = await renderGrid();
    const name = people[2]!.firstName;
    ref.current!.setSearch(name);
    await fixture.whenStable(); // Angular
    await waitFor(() => expect(dataRows().every((r) => r.textContent?.includes(name))).toBe(true));
    expect(dataRows().length).toBeLessThan(people.length);
    expect(within(screen.getByRole('toolbar')).getByRole('searchbox')).toHaveValue(name);
  });

  it('ref.openShortcuts opens the keyboard shortcuts dialog without a toolbar', async () => {
    const { ref, fixture } = await renderGrid({ showToolbar: false });
    ref.current!.openShortcuts();
    await fixture.whenStable(); // Angular
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
  });
});
