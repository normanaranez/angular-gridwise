import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { describe, expect, it } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular

// tests/setup.ts makes every element 1200px wide.
const WIDTH = 1200;

interface Item {
  id: string;
  name: string;
  email: string;
  age: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', email: 'ada@example.com', age: 30 },
  { id: 'b', name: 'Bob', email: 'bob@example.com', age: 40 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', size: 100 },
  { accessorKey: 'email', header: 'Email', size: 200 },
  { accessorKey: 'age', header: 'Age', size: 100 },
];

// Angular: the ref is the component; act() is the fixture settling.
const renderGrid = async (extra: Partial<DataGridProps<Item>> = {}) => {
  const ref: { current: DataGrid<Item> | null } = { current: null };
  const { fixture } = await render<Item>({ columns, data, getRowId: (r) => r.id, height: 400, ...extra }, { ref });
  const act = async (fn: () => void) => {
    fn();
    await fixture.whenStable();
  };
  return { ref, act };
};
const width = (id: string) => parseFloat(document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!.style.width);

describe('size columns to fit', () => {
  it('ref.sizeColumnsToFit() fills the grid width, keeping the columns in proportion', async () => {
    const { ref, act } = await renderGrid();
    await act(() => ref.current!.sizeColumnsToFit());
    expect([width('name'), width('email'), width('age')]).toEqual([300, 600, 300]);
  });

  it('never passes a column’s maxSize or goes under its minSize', async () => {
    const { ref, act } = await renderGrid({
      columns: [
        { accessorKey: 'name', header: 'Name', size: 100, maxSize: 150 },
        { accessorKey: 'email', header: 'Email', size: 200 },
        { accessorKey: 'age', header: 'Age', size: 100, minSize: 90 },
      ],
    });
    await act(() => ref.current!.sizeColumnsToFit());
    expect(width('name')).toBe(150);
    expect(width('age')).toBeGreaterThanOrEqual(90);
    expect(width('name') + width('email') + width('age')).toBe(WIDTH);
  });

  it('meta.fit false, unresizable and built-in columns keep their widths and leave the rest to the others', async () => {
    const { ref, act } = await renderGrid({
      selectionMode: 'multiple',
      checkboxSelection: true,
      columns: [
        { accessorKey: 'name', header: 'Name', size: 100, meta: { fit: false } },
        { accessorKey: 'email', header: 'Email', size: 200 },
        { accessorKey: 'age', header: 'Age', size: 80, meta: { resizable: false } },
      ],
    });
    const checkbox = width('__select__');
    await act(() => ref.current!.sizeColumnsToFit());
    expect(width('name')).toBe(100);
    expect(width('age')).toBe(80);
    expect(width('__select__')).toBe(checkbox);
    expect(width('email')).toBe(WIDTH - 100 - 80 - checkbox);
  });

  it('hidden columns take no part', async () => {
    const { ref, act } = await renderGrid({ initialConfig: { columnVisibility: { age: false } } });
    await act(() => ref.current!.sizeColumnsToFit());
    expect([width('name'), width('email')]).toEqual([400, 800]);
  });

  it('fitColumns fits on first render without adding an undo step', async () => {
    const { ref } = await renderGrid({ fitColumns: true });
    await waitFor(() => expect(width('name') + width('email') + width('age')).toBe(WIDTH));
    expect(ref.current!.canUndo()).toBe(false);
  });

  it('fitColumns fits again when a column is hidden', async () => {
    const { ref, act } = await renderGrid({ fitColumns: true });
    await waitFor(() => expect(width('age')).toBe(300));
    await act(() => ref.current!.setConfig({ columnVisibility: { age: false } }));
    await waitFor(() => expect(width('name') + width('email')).toBe(WIDTH));
  });

  it('the header menu’s "Size columns to fit" fits the columns, and undo restores the widths', async () => {
    const { ref, act } = await renderGrid();
    await act(() => fireEvent.click(screen.getByRole('button', { name: 'Name column menu' })));
    await act(() => fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Size columns to fit' })));
    expect(width('name') + width('email') + width('age')).toBe(WIDTH);
    await act(() => ref.current!.undo());
    expect([width('name'), width('email'), width('age')]).toEqual([100, 200, 100]);
  });
});
