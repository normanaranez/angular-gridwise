import { fireEvent, screen } from '@testing-library/dom';
import { describe, expect, test, vi } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid';
import type { DataGridProps, GridColumnDef } from '../../src/lib/types';

// Angular-only: editing when the grid or its rows change under an open editor or a pending save (plan Review Focus).

interface Item {
  id: string;
  name: string;
}
const items: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name', meta: { editable: true } }];

async function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const base = { columns, data: items, getRowId: (r: Item) => r.id, height: 300 };
  const utils = await render<Item>({ ...base, ...props });
  return { base, settle: () => utils.fixture.whenStable(), ...utils };
}
const cellEl = (rowId: string) => document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="name"]`)!;

describe('editing lifecycle', () => {
  test('an editor whose row leaves the data closes without an error', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { base, settle, rerender } = await renderGrid();
    fireEvent.doubleClick(cellEl('a'));
    await settle();
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toBeInTheDocument();
    await rerender({ ...base, data: items.filter((i) => i.id !== 'a') });
    await settle();
    expect(screen.queryByRole('textbox', { name: 'Edit Name' })).not.toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
