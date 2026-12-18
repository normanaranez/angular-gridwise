import { fireEvent, screen, waitFor } from '@testing-library/dom'; // Angular
import { describe, expect, test, vi } from 'vitest';
import { act, renderHook } from '../helpers/renderHook'; // Angular
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import { injectDataGrid, type InjectDataGridOptions } from '../../src/lib/core/useDataGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { FetchPageParams, GridColumnDef } from '../../src/lib/types'; // Angular

interface Item {
  id: string;
  a: string;
  b: string;
}
const data: Item[] = [
  { id: '1', a: 'A1', b: 'B1' },
  { id: '2', a: 'A2', b: 'B2' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'a', header: 'A' },
  { accessorKey: 'b', header: 'B' },
];

function renderHeadless(options: Partial<InjectDataGridOptions<Item>> = {}) {
  // Angular: the probe component is an inject function run by renderHook.
  const { result } = renderHook(() => injectDataGrid<Item>(() => ({ columns, data, getRowId: (r) => r.id, ...options })));
  return () => result.current;
}

describe('column events use the onXChange names', () => {
  test('onColumnOrderChange gets the new order and the moved column', () => {
    const onColumnOrderChange = vi.fn();
    const grid = renderHeadless({ onColumnOrderChange });
    act(() => void grid().actions.moveColumn('b', 'a'));
    expect(onColumnOrderChange).toHaveBeenCalledWith(['b', 'a'], { columnId: 'b' });
  });

  test('onColumnPinningChange gets the whole pinning and what changed', () => {
    const onColumnPinningChange = vi.fn();
    const grid = renderHeadless({ onColumnPinningChange });
    act(() => grid().actions.pinColumn('b', 'left'));
    expect(onColumnPinningChange).toHaveBeenCalledWith({ left: ['b'], right: [] }, { columnIds: ['b'], side: 'left' });
  });

  test('onColumnSizingChange gets the sizes', async () => {
    const onColumnSizingChange = vi.fn();
    const grid = renderHeadless({ onColumnSizingChange });
    act(() => grid().table.setColumnSizing({ a: 222 }));
    await waitFor(() => expect(onColumnSizingChange).toHaveBeenCalledWith(expect.objectContaining({ a: 222 })));
  });
});

describe('renamed props', () => {
  test('cellSelection={false} turns cell range selection off', () => {
    const grid = renderHeadless({ cellSelection: false });
    expect(grid().table.options.enableCellSelection).toBe(false);
  });

  // 4c: detail panels.
  test.todo('detailExpandMode and onDetailExpandedChange work like expandMode and onDetailToggle');

  test('loadMoreThreshold asks for the next page earlier', async () => {
    const page = (start: number) => Array.from({ length: 60 }, (_, i) => ({ id: String(start + i), a: `A${start + i}`, b: '' }));
    const fetchPage = vi.fn(async (p: FetchPageParams<number>) => ({ rows: page(p.pageParam ?? 0), nextCursor: (p.pageParam ?? 0) + 60 }));
    await render<Item>({ columns, fetchPage, getRowId: (r) => r.id, height: 300, loadMoreThreshold: 100 });
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
  });
});

describe('ref selectAll and expandAll', () => {
  test('selectAll takes an options object', async () => {
    const ref: { current: DataGrid<Item> | null } = { current: null }; // Angular
    const { fixture } = await render<Item>({ columns, data, getRowId: (r) => r.id, height: 300, selectionMode: 'multiple' }, { ref });
    ref.current!.selectAll({ acrossPages: false });
    await fixture.whenStable(); // Angular: act()
    expect(ref.current!.getSelectedRows().map((r) => r.id)).toEqual(['1', '2']);
  });

  test('expandAll and collapseAll open and close row groups', async () => {
    const ref: { current: DataGrid<Item> | null } = { current: null }; // Angular
    const { fixture } = await render<Item>(
      { columns, data, getRowId: (r) => r.id, height: 300, showGroupPanel: true, initialConfig: { grouping: ['b'] } },
      { ref },
    );
    const dataRows = () => document.querySelectorAll('[role="row"][data-row-id="1"], [role="row"][data-row-id="2"]').length;
    expect(dataRows()).toBe(0);
    ref.current!.expandAll();
    await fixture.whenStable(); // Angular: act()
    expect(dataRows()).toBe(2);
    ref.current!.collapseAll();
    await fixture.whenStable(); // Angular: act()
    expect(dataRows()).toBe(0);
  });
});

describe('default hotkeys', () => {
  test('a grid shortcut cancels the browser action (Ctrl+Shift+R aligns, it does not reload)', async () => {
    const { fixture } = await render<Item>({ columns, data, getRowId: (r) => r.id });
    const cell = screen.getByRole('gridcell', { name: 'A1' });
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    await fixture.whenStable(); // Angular: React's fireEvent runs in act(), which applies the table state before the key
    const allowed = fireEvent.keyDown(screen.getByRole('grid'), { key: 'R', code: 'KeyR', ctrlKey: true, shiftKey: true });
    expect(allowed).toBe(false);
    await waitFor(() => expect(screen.getByRole('gridcell', { name: 'A1' }).className).toMatch(/text-right|justify-end/));
  });
});
