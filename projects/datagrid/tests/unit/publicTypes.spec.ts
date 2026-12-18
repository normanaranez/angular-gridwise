import { expect, test } from 'vitest';
import type { DataGridProps, FetchPage, FetchPageParams, FilterItem, GridActions, GridConfig, GridView, InjectDataGridOptions } from '../../src/lib';
// Angular: Phase 4 — UseGridInfiniteQueryOptions comes with the angular-query entry.

interface Item {
  id: string;
}

// Compile-time checks: `pnpm typecheck` fails if these stop being accepted.
test('fetchPage accepts a function with a typed cursor', () => {
  const byOffset: FetchPage<Item, number> = async (p: FetchPageParams<number>) => ({ rows: [], nextCursor: (p.pageParam ?? 0) + 1 });
  const props: Pick<DataGridProps<Item>, 'fetchPage'> = { fetchPage: byOffset };
  // Angular: Phase 4 — const query: Pick<UseGridInfiniteQueryOptions<Item>, 'fetchPage'> = { fetchPage: byOffset };
  expect(props.fetchPage).toBe(byOffset); // Angular: Phase 4 — React compares with query.fetchPage
});

test('filter values are typed, so a bare string is a type error', () => {
  const ok: FilterItem = { id: 'age', value: { kind: 'number', op: 'greaterThan', value: 3 } };
  // @ts-expect-error a bare string filters nothing
  const bad: FilterItem = { id: 'age', value: 'x' };
  const setFilter: GridActions['setColumnFilter'] = () => undefined;
  // @ts-expect-error same for the action
  setFilter('age', 'x');
  expect([ok, bad].length).toBe(2);
});

test('injectDataGrid options leave out props only the styled grid reads', () => {
  type Options = InjectDataGridOptions<Item>;
  // @ts-expect-error UI-only: render your own toolbar
  const toolbar: Options['showToolbar'] = undefined;
  // @ts-expect-error UI-only: you set the height of your own markup
  const height: Options['height'] = undefined;
  const data: Options['data'] = [];
  expect([toolbar, height, data]).toHaveLength(3);
});

test('configs from the grid have every field; configs you pass in may leave some out', () => {
  const fromGrid = (c: GridConfig) => {
    const search: string = c.globalFilter;
    const grouping: string[] = c.grouping;
    const open: boolean = c.sidebarOpen;
    return [search, grouping, open, c.density];
  };
  const handBuilt: NonNullable<DataGridProps<Item>['config']> = {
    version: 1,
    columnOrder: [],
    columnSizing: {},
    columnVisibility: {},
    columnPinning: { left: [], right: [] },
    sorting: [],
    columnFilters: [],
    alignment: {},
  };
  const view: GridView = { id: 'v', name: 'View', config: handBuilt };
  expect([fromGrid, view]).toHaveLength(2);
});

test('defaultHotkeys and aggregations are read-only', async () => {
  const { defaultHotkeys, aggregations } = await import('../../src/lib');
  const write = () => {
    // @ts-expect-error the shared default bindings can't be reassigned
    defaultHotkeys.copy = 'Mod+X';
    // @ts-expect-error the shared aggregation table can't be reassigned
    aggregations.sum = () => 0;
  };
  expect(typeof write).toBe('function');
});

test('1.0 removed the deprecated prop names and filter ops', () => {
  const props: Partial<DataGridProps<{ id: string }>>[] = [
    // @ts-expect-error renamed to loadMoreThreshold
    { threshold: 5 },
    // @ts-expect-error renamed to cellSelection
    { enableCellSelection: true },
    // @ts-expect-error renamed to onColumnOrderChange
    { onColumnMove: () => undefined },
    // @ts-expect-error renamed to onColumnSizingChange
    { onColumnResize: () => undefined },
    // @ts-expect-error renamed to onColumnPinningChange
    { onColumnPin: () => undefined },
    // @ts-expect-error renamed to detailExpandMode
    { expandMode: 'single' },
    // @ts-expect-error renamed to onDetailExpandedChange
    { onDetailToggle: () => undefined },
    // @ts-expect-error renamed to filterCell
    { classNames: { filterRow: 'x' } },
  ];
  // @ts-expect-error short number ops are gone
  const item: FilterItem = { id: 'n', value: { kind: 'number', op: 'gte', value: 1 } };
  const ref = {} as import('../../src/lib').DataGridRef<{ id: string }>;
  // @ts-expect-error selectAll takes an options object
  const call = () => ref.selectAll(true);
  expect([props.length, typeof item, typeof call]).toEqual([8, 'object', 'function']);
});

test('1.0 no longer exports the internal helpers deprecated in 0.5', async () => {
  const main = await import('../../src/lib');
  const headless = await import('../../src/lib/headless');
  for (const name of ['gridFeatures', 'resolveTheme', 'themeToCssVars', 'tokenVar', 'LocaleProvider', 'useLocale', 'sanitizeConfig']) {
    expect(name in main, name).toBe(false);
  }
  for (const name of ['gridFeatures', 'injectGridVirtualizer', 'buildColumnTree', 'moveColumn', 'injectGridConfig', 'injectViews', 'injectInfiniteRows', // Angular: inject* names
    'useGridVirtualizer', 'useGridConfig', 'useViews', 'useInfiniteRows', 'formatValue', 'buildTree', 'defaultExpandedIds']) {
    expect(name in headless, name).toBe(false);
  }
});

test('1.2 pagination, pinned rows and cell menu types are public', async () => {
  const { en } = await import('../../src/lib');
  type P = DataGridProps<Item>;
  const props: Pick<P, 'pagination' | 'pageSizeOptions' | 'onPaginationChange' | 'pinnedTopRows' | 'pinnedBottomRows' | 'cellContextMenu'> = {
    pagination: true,
    pageSizeOptions: [10, 20],
    onPaginationChange: (s: import('../../src/lib').PaginationState) => void s.pageIndex,
    pinnedTopRows: [{ id: 't' }],
    pinnedBottomRows: [{ id: 'b' }],
    cellContextMenu: true,
  };
  const pageIndex: FetchPageParams['pageIndex'] = 0;
  const groupsIndex: import('../../src/lib').FetchGroupsParams['pageIndex'] = 0;
  const set: import('../../src/lib').DataGridRef<Item>['setPagination'] = (next: Partial<import('../../src/lib').PaginationState>) => void next;
  const api: Pick<import('../../src/lib').GridPaginationApi, 'pageCount' | 'rowCount' | 'canNextPage' | 'canPreviousPage'> = {
    pageCount: undefined,
    rowCount: 3,
    canNextPage: false,
    canPreviousPage: false,
  };
  const slots: import('../../src/lib').ClassNameSlot[] = ['pager', 'pinnedRow'];
  expect([props.pagination, pageIndex, groupsIndex, typeof set, api.rowCount, slots.length]).toEqual([true, 0, 0, 'function', 3, 2]);
  expect(en.pageStatus(3, 12)).toBe('Page 3 of 12');
  expect(en.pageStatus(3)).toBe('Page 3');
  expect(en.pageRange(51, 75, 300)).toBe('51–75 of 300');
  expect(en.pageRange(51, 75)).toBe('51–75');
  expect(en.filterByValue('Sales')).toBe('Filter by “Sales”');
  expect([en.copy, en.copyWithHeaders, en.pagination, en.rowsPerPage, en.firstPage, en.previousPage, en.nextPage, en.lastPage]).toEqual([
    'Copy', 'Copy with headers', 'Pagination', 'Rows per page', 'First page', 'Previous page', 'Next page', 'Last page',
  ]);
});

test('1.3 row drag and fill handle types are public', async () => {
  const { en, defaultHotkeys } = await import('../../src/lib');
  type P = DataGridProps<Item>;
  const drop: import('../../src/lib').RowDropEvent<Item> = { row: { id: 'a' }, rowId: 'a', targetRow: { id: 'b' }, targetRowId: 'b', position: 'inside' };
  const props: Pick<P, 'rowDrag' | 'onRowDrop' | 'canDropRow' | 'fillHandle'> = {
    rowDrag: true,
    onRowDrop: (e) => void e.position,
    canDropRow: (e: import('../../src/lib').RowDropEvent<Item>) => e.position !== 'inside',
    fillHandle: true,
  };
  const source: import('../../src/lib').CellEditParams<Item>['source'] = 'fill';
  const slots: import('../../src/lib').ClassNameSlot[] = ['rowDragHandle', 'fillHandle'];
  const action: import('../../src/lib').GridHotkeyAction = 'fillDown';
  expect([props.canDropRow?.(drop), source, slots.length, defaultHotkeys[action]]).toEqual([false, 'fill', 2, 'Mod+D']);
  expect(en.cellsFilled(1)).toBe('Filled 1 cell');
  expect(en.cellsFilled(3)).toBe('Filled 3 cells');
  expect(en.rowDragHandle).toBe('Drag to move row');
  expect(en.rowDragStart('Ada')).toBe('Picked up Ada. Use the arrow keys to move, Space to drop, Escape to cancel.');
  expect(en.rowDragOver('Ada', 'before', 'Bob')).toBe('Ada: before Bob');
  expect(en.rowDragOver('Ada', 'inside', 'Docs')).toBe('Ada: inside Docs');
  expect(en.rowDrop('Ada', 'after', 'Bob')).toBe('Moved Ada after Bob');
  expect(en.rowDragCancel('Ada')).toBe('Move of Ada cancelled');
});
