import { screen } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';
import { flatColumns, makePeople } from '../fixtures';
import { renderGrid } from './renderGrid';

describe('renderGrid', () => {
  it('maps onFilterChange to the filterChange output with React arguments', async () => {
    const onFilterChange = vi.fn();
    const ref = { current: null as import('../../src/lib/DataGrid').DataGrid<ReturnType<typeof makePeople>[number]> | null };
    await renderGrid({ columns: flatColumns, data: makePeople(3), getRowId: (r) => r.id, onFilterChange }, { ref });
    expect(screen.getByRole('grid')).toBeInTheDocument();
    ref.current!.setSearch('First2');
    await vi.waitFor(() => expect(onFilterChange).toHaveBeenCalledWith([], 'First2'));
  });
});
