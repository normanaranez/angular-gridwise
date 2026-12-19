import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { ChangeDetectionStrategy, Component, createComponent, EnvironmentInjector, type TemplateRef, viewChild } from '@angular/core'; // Angular
import { TestBed } from '@angular/core/testing'; // Angular
import { describe, expect, test, vi } from 'vitest';
import { act, renderHook } from '../helpers/renderHook'; // Angular
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import { injectDataGrid, type InjectDataGridOptions } from '../../src/lib/core/useDataGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { FetchPageParams, GridColumnDef, GridRow } from '../../src/lib/types'; // Angular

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

// Angular: React's `renderDetail` function is a template with the row as `$implicit`.
@Component({
  selector: 'gw-test-api-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-template #detail let-row><p>Detail {{ row.original.a }}</p></ng-template>`,
})
class DetailTemplate {
  readonly detail = viewChild.required<TemplateRef<{ $implicit: GridRow<Item> }>>('detail');
}
function detailTemplate(): TemplateRef<{ $implicit: GridRow<Item> }> {
  const ref = createComponent(DetailTemplate, { environmentInjector: TestBed.inject(EnvironmentInjector) });
  ref.changeDetectorRef.detectChanges();
  return ref.instance.detail();
}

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

  test('detailExpandMode and onDetailExpandedChange work like expandMode and onDetailToggle', async () => {
    const onDetailExpandedChange = vi.fn();
    const { fixture } = await render<Item>({
      columns,
      data,
      getRowId: (r) => r.id,
      height: 300,
      renderDetail: detailTemplate(),
      detailExpandMode: 'single',
      onDetailExpandedChange,
    });
    const arrowOf = (id: string) => within(document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!).getByRole('button', { name: /Expand row|Collapse row/ });
    fireEvent.click(arrowOf('1'));
    await fixture.whenStable(); // Angular
    fireEvent.click(arrowOf('2'));
    await fixture.whenStable(); // Angular
    expect(screen.queryByText('Detail A1')).toBeNull();
    expect(screen.getByText('Detail A2')).toBeInTheDocument();
    expect(onDetailExpandedChange.mock.calls.map(([row, open]) => `${row.id}:${open}`)).toEqual(['1:true', '1:false', '2:true']);
  });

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

describe('getFilterOptions context', () => {
  test('gets an abort signal and the other columns\' filters; closing the filter aborts the request', async () => {
    const seen: { signal?: AbortSignal; columnFilters?: unknown; globalFilter?: string } = {};
    const getFilterOptions = vi.fn((_id: string, ctx: { signal: AbortSignal; columnFilters: unknown; globalFilter: string }) => {
      Object.assign(seen, ctx);
      return new Promise<string[]>(() => undefined);
    });
    const setColumns: GridColumnDef<Item>[] = [
      { accessorKey: 'a', header: 'A', meta: { filterType: 'set' } },
      { accessorKey: 'b', header: 'B' },
    ];
    const bFilter = { id: 'b', value: { kind: 'text' as const, op: 'contains' as const, value: 'B' } };
    const aFilter = { id: 'a', value: { kind: 'set' as const, values: ['A1'] } };
    const { fixture } = await render<Item>({
      columns: setColumns,
      fetchPage: async () => ({ rows: data }),
      getRowId: (r) => r.id,
      getFilterOptions,
      initialConfig: { columnFilters: [aFilter, bFilter], globalFilter: 'x' },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Filter A' }));
    await fixture.whenStable(); // Angular: act()
    await waitFor(() => expect(getFilterOptions).toHaveBeenCalledTimes(1));
    expect(getFilterOptions.mock.calls[0]![0]).toBe('a');
    expect(seen.columnFilters).toEqual([bFilter]);
    expect(seen.globalFilter).toBe('x');
    expect(seen.signal?.aborted).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Filter A' }));
    await fixture.whenStable(); // Angular: act()
    await waitFor(() => expect(seen.signal?.aborted).toBe(true));
  });
});

describe('getFilterOptions context stays current', () => {
  test('an open set filter asks again when another filter or the search changes', async () => {
    const getFilterOptions = vi.fn((_id: string, _ctx: { columnFilters: unknown; globalFilter: string }) => ['A1', 'A2']);
    const ref: { current: DataGrid<Item> | null } = { current: null }; // Angular
    const { fixture } = await render<Item>(
      {
        columns: [
          { accessorKey: 'a', header: 'A', meta: { filterType: 'set' } },
          { accessorKey: 'b', header: 'B' },
        ],
        // A data source that keeps its rows while it refetches (React Query's placeholderData): the row count never changes.
        dataSource: { rows: data, hasNextPage: false, isFetching: false, isLoading: false, error: null, fetchNextPage: () => undefined, retry: () => undefined },
        getRowId: (r) => r.id,
        getFilterOptions,
        sidebar: { filters: true, defaultTab: 'filters' },
        initialConfig: { sidebarOpen: true },
      },
      { ref },
    );
    await waitFor(() => expect(getFilterOptions).toHaveBeenCalled());
    const bFilter = { id: 'b', value: { kind: 'text' as const, op: 'contains' as const, value: 'B' } };
    ref.current!.setConfig({ columnFilters: [bFilter], globalFilter: 'q' });
    await fixture.whenStable(); // Angular: act()
    await waitFor(() =>
      expect(getFilterOptions).toHaveBeenLastCalledWith('a', expect.objectContaining({ columnFilters: [bFilter], globalFilter: 'q' })),
    );
  });
});
