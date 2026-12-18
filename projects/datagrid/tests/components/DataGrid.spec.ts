import { screen, within } from '@testing-library/dom';
import { describe, expect, it } from 'vitest';
import { renderGrid } from '../helpers/renderGrid'; // Angular
import { flatColumns, groupedColumns, makePeople } from '../fixtures';

describe('DataGrid', () => {
  it('renders headers and rows from client data', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(50), getRowId: (r) => r.id }); // Angular
    const grid = screen.getByRole('grid');
    expect(within(grid).getByRole('columnheader', { name: /First name/ })).toBeInTheDocument();
    expect(within(grid).getByText('First1')).toBeInTheDocument();
    expect(grid).toHaveAttribute('aria-colcount', '4');
  });

  it('renders grouped headers on two rows', async () => {
    await renderGrid({ columns: groupedColumns, data: makePeople(5), getRowId: (r) => r.id }); // Angular
    expect(screen.getByRole('columnheader', { name: /^Name/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Details/ })).toBeInTheDocument();
    expect(screen.getAllByRole('row').filter((r) => r.getAttribute('aria-rowindex') === '1')).toHaveLength(1);
  });

  it('a column outside any header group spans every header row, so its label is centred', async () => {
    await renderGrid({ columns: groupedColumns, data: makePeople(5), getRowId: (r) => r.id }); // Angular
    const rowHeight = parseFloat(screen.getAllByRole('row')[0]!.style.height);
    const joined = screen.getByRole('columnheader', { name: /^Joined/ });
    expect(joined.style.height).toBe(`${rowHeight * 2}px`);
    expect(joined.style.marginTop).toBe(`${-rowHeight}px`);
    // A grouped column keeps its own row.
    const age = screen.getByRole('columnheader', { name: /^Age/ });
    expect(age.style.height).toBe('');
    expect(age.style.marginTop).toBe('');
  });
});
