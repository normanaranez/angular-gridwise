import { fireEvent, screen, waitFor } from '@testing-library/dom'; // Angular
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '../helpers/renderHook'; // Angular
import { renderGrid } from '../helpers/renderGrid'; // Angular
import { injectDataGrid, type DataGridInstance, type InjectDataGridOptions } from '../../src/lib/core/useDataGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps, FetchPageParams, FetchPageResult, GridColumnDef } from '../../src/lib/types'; // Angular

interface Item {
  id: string;
  n: number;
  name: string;
}
const items: Item[] = Array.from({ length: 60 }, (_, i) => ({ id: `r${i}`, n: i, name: i % 2 ? 'odd' : 'even' }));
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'n', header: 'N' },
  { accessorKey: 'name', header: 'Name' },
];

function renderHeadless(extra: Partial<InjectDataGridOptions<Item>> = {}, data: Item[] = items) {
  // Angular: the probe component is an inject function run by renderHook.
  const view = renderHook(() => injectDataGrid<Item>(() => ({ columns, data, getRowId: (r) => r.id, ...extra })));
  return { grid: () => view.result.current, view };
}
const ids = (g: DataGridInstance<Item>) => g.rows.map((r) => r.id);
// Angular: React's render(<DataGrid …/>) and its ref.
const render = (props: Partial<DataGridProps<Item>>, ref?: { current: DataGrid<Item> | null }) =>
  renderGrid<Item>({ columns, getRowId: (r) => r.id, height: 400, ...props }, ref ? { ref } : {});

afterEach(() => vi.restoreAllMocks());

describe('pagination: client data', () => {
  it('pagination shows the first pageSize rows and pages forward', () => {
    const { grid } = renderHeadless({ pagination: true, pageSize: 25 });
    expect(grid().rows).toHaveLength(25);
    expect(ids(grid())[0]).toBe('r0');
    expect(grid().pagination).toMatchObject({ pageIndex: 0, pageSize: 25, pageCount: 3, rowCount: 60, canPreviousPage: false, canNextPage: true });
    act(() => grid().pagination!.setPagination({ pageIndex: 2 }));
    expect(grid().rows).toHaveLength(10);
    expect(ids(grid())[0]).toBe('r50');
    expect(grid().pagination).toMatchObject({ pageIndex: 2, canPreviousPage: true, canNextPage: false });
  });

  it('pageSize defaults to 25 with pagination', () => {
    const { grid } = renderHeadless({ pagination: true });
    expect(grid().rows).toHaveLength(25);
    expect(grid().pagination!.pageSize).toBe(25);
  });

  it('a sort change goes back to the first page', () => {
    const { grid } = renderHeadless({ pagination: true });
    act(() => grid().pagination!.setPagination({ pageIndex: 1 }));
    act(() => grid().actions.setSorting([{ id: 'n', desc: true }]));
    expect(grid().pagination!.pageIndex).toBe(0);
    expect(ids(grid())[0]).toBe('r59');
  });

  it('a page size change goes back to the first page', () => {
    const { grid } = renderHeadless({ pagination: true });
    act(() => grid().pagination!.setPagination({ pageIndex: 2 }));
    act(() => grid().pagination!.setPagination({ pageSize: 10 }));
    expect(grid().pagination).toMatchObject({ pageIndex: 0, pageSize: 10, pageCount: 6 });
    expect(grid().rows).toHaveLength(10);
  });

  it('data that shrinks below the current page clamps the page index', () => {
    // Angular: React's Probe component with a data prop is renderHook with props.
    const view = renderHook((p: { data: Item[] }) => injectDataGrid<Item>(() => ({ columns, data: p.data, getRowId: (r) => r.id, pagination: true })), {
      initialProps: { data: items },
    });
    act(() => view.result.current.pagination!.setPagination({ pageIndex: 2 }));
    view.rerender({ data: items.slice(0, 30) });
    expect(view.result.current.pagination!.pageIndex).toBe(1);
    expect(ids(view.result.current)[0]).toBe('r25');
  });

  it('asking for a page past the end shows the last page', () => {
    const { grid } = renderHeadless({ pagination: true });
    act(() => grid().pagination!.setPagination({ pageIndex: 9 }));
    expect(grid().pagination!.pageIndex).toBe(2);
    expect(ids(grid())[0]).toBe('r50');
  });

  it('onPaginationChange receives the new state', () => {
    const onPaginationChange = vi.fn();
    const { grid } = renderHeadless({ pagination: true, onPaginationChange });
    act(() => grid().pagination!.setPagination({ pageIndex: 1 }));
    expect(onPaginationChange).toHaveBeenLastCalledWith({ pageIndex: 1, pageSize: 25 });
  });

  it('without pagination, grid.pagination is null and every row renders', () => {
    const { grid } = renderHeadless();
    expect(grid().pagination).toBeNull();
    expect(grid().rows).toHaveLength(60);
  });

  it('pagination with fetchGroups is ignored and warns once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { grid } = renderHeadless({
      pagination: true,
      data: undefined,
      fetchPage: async () => ({ rows: [] }),
      fetchGroups: async () => ({ groups: [] }),
    });
    expect(grid().pagination).toBeNull();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes('pagination'))).toHaveLength(1);
  });
});

describe('pagination: styled grid', () => {
  const cellWith = (text: string) => screen.getAllByRole('gridcell').find((c) => c.textContent === text)!;

  it('ref.setPagination shows that page', async () => {
    const ref = { current: null as DataGrid<Item> | null }; // Angular
    await render({ data: items, pagination: true }, ref);
    expect(cellWith('0')).toBeDefined();
    act(() => ref.current!.setPagination({ pageIndex: 1 }));
    await waitFor(() => expect(cellWith('25')).toBeDefined());
    expect(screen.getAllByRole('gridcell').some((c) => c.textContent === '0')).toBe(false);
  });

  it('keyboard focus moves to the first row of the new page', async () => {
    const ref = { current: null as DataGrid<Item> | null }; // Angular
    const { fixture } = await render({ data: items, pagination: true }, ref);
    const cell = cellWith('3');
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    await fixture.whenStable(); // Angular
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement?.textContent).toBe('4'));
    act(() => ref.current!.setPagination({ pageIndex: 1 }));
    await waitFor(() => expect(document.activeElement?.textContent).toBe('25'));
  });
});

describe('pagination: server data', () => {
  type Call = { params: FetchPageParams; resolve: (r: FetchPageResult<Item>) => void };
  function serverApi(opts: { total?: number } = {}) {
    const calls: Call[] = [];
    const fetchPage = vi.fn((params: FetchPageParams) => new Promise<FetchPageResult<Item>>((resolve) => calls.push({ params, resolve })));
    const respond = (i: number, more = true) =>
      act(async () => {
        const from = calls[i]!.params.pageIndex * 25;
        calls[i]!.resolve({
          rows: items.slice(from, from + 25),
          nextCursor: more ? `c${calls[i]!.params.pageIndex + 1}` : null,
          ...(opts.total === undefined ? {} : { totalCount: opts.total }),
        });
      });
    return { fetchPage, calls, respond };
  }

  it('server pagination asks fetchPage for the page shown, with its pageIndex', async () => {
    const api = serverApi({ total: 60 });
    const { grid } = renderHeadless({ pagination: true, data: undefined, fetchPage: api.fetchPage });
    expect(api.calls[0]!.params).toMatchObject({ pageIndex: 0, pageParam: undefined, pageSize: 25 });
    await api.respond(0);
    expect(grid().pagination).toMatchObject({ pageCount: 3, rowCount: 60, canNextPage: true });
    act(() => grid().pagination!.setPagination({ pageIndex: 1 }));
    expect(api.calls[1]!.params).toMatchObject({ pageIndex: 1, pageParam: 'c1' });
    await api.respond(1);
    expect(grid().rows).toHaveLength(25);
    expect(ids(grid())[0]).toBe('r25');
  });

  it('jumping to the last page passes pageIndex with no known cursor', async () => {
    const api = serverApi({ total: 60 });
    const { grid } = renderHeadless({ pagination: true, data: undefined, fetchPage: api.fetchPage });
    await api.respond(0);
    act(() => grid().pagination!.setPagination({ pageIndex: 2 }));
    expect(api.calls.at(-1)!.params).toMatchObject({ pageIndex: 2, pageParam: undefined });
  });

  it('without totalCount, Next follows nextCursor', async () => {
    const api = serverApi();
    const { grid } = renderHeadless({ pagination: true, data: undefined, fetchPage: api.fetchPage });
    await api.respond(0);
    expect(grid().pagination).toMatchObject({ pageCount: undefined, canNextPage: true });
    act(() => grid().pagination!.setPagination({ pageIndex: 1 }));
    await api.respond(1, false);
    expect(grid().pagination).toMatchObject({ pageIndex: 1, canNextPage: false, canPreviousPage: true });
  });

  it('a page response that arrives after a filter change is dropped', async () => {
    const api = serverApi({ total: 60 });
    const { grid } = renderHeadless({ pagination: true, data: undefined, fetchPage: api.fetchPage });
    await api.respond(0);
    act(() => grid().pagination!.setPagination({ pageIndex: 1 }));
    act(() => grid().actions.setGlobalFilter('x'));
    expect(grid().pagination!.pageIndex).toBe(0);
    const fresh = api.calls.at(-1)!;
    expect(fresh.params).toMatchObject({ pageIndex: 0, globalFilter: 'x' });
    await act(async () => api.calls[1]!.resolve({ rows: [items[40]!], nextCursor: null, totalCount: 60 }));
    expect(ids(grid())).not.toContain('r40');
  });
});

describe('pagination: pager bar', () => {
  const renderPaged = (extra: Partial<DataGridProps<Item>> = {}) => render({ data: items, pagination: true, ...extra });
  const pager = () => screen.getByRole('navigation', { name: 'Pagination' });
  const firstN = () => screen.getAllByRole('gridcell').find((c) => c.getAttribute('data-col-id') === 'n')!.textContent;

  it('the pager shows the range, the page and the rows-per-page choice', async () => {
    await renderPaged();
    expect(pager().textContent).toContain('1–25 of 60');
    expect(pager().textContent).toContain('Page 1 of 3');
    const select = screen.getByRole('combobox', { name: 'Rows per page' });
    expect(Array.from((select as HTMLSelectElement).options).map((o) => o.value)).toEqual(['10', '25', '50', '100']);
  });

  it('Next, Previous, First and Last move between pages and disable at the ends', async () => {
    const { fixture } = await renderPaged();
    const btn = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
    const click = async (name: string) => {
      fireEvent.click(btn(name));
      await fixture.whenStable(); // Angular
    };
    expect(btn('First page').disabled).toBe(true);
    expect(btn('Previous page').disabled).toBe(true);
    await click('Next page');
    expect(firstN()).toBe('25');
    await click('Last page');
    expect(firstN()).toBe('50');
    expect(btn('Next page').disabled).toBe(true);
    expect(btn('Last page').disabled).toBe(true);
    await click('Previous page');
    expect(firstN()).toBe('25');
    await click('First page');
    expect(firstN()).toBe('0');
  });

  it('Last is hidden when the page count is unknown', async () => {
    await render({ fetchPage: async () => ({ rows: items.slice(0, 25), nextCursor: 'x' }), pagination: true });
    await waitFor(() => expect(pager().textContent).toContain('Page 1'));
    expect(pager().textContent).not.toContain('Page 1 of');
    expect(screen.queryByRole('button', { name: 'Last page' })).toBeNull();
  });

  it('changing rows per page shows the new size from the first page', async () => {
    const { fixture } = await renderPaged({ pageSizeOptions: [10, 30] });
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await fixture.whenStable(); // Angular
    fireEvent.change(screen.getByRole('combobox', { name: 'Rows per page' }), { target: { value: '30' } });
    await fixture.whenStable(); // Angular
    expect(pager().textContent).toContain('1–30 of 60');
    expect(firstN()).toBe('0');
  });

  it('the status footer counts every row, not just the page', async () => {
    await renderPaged();
    expect(screen.getByText('60 rows')).toBeInTheDocument();
  });

  it('classNames.pager styles the pager', async () => {
    await renderPaged({ classNames: { pager: 'my-pager' } });
    expect(pager().className).toContain('my-pager');
  });

  it('without pagination there is no pager', async () => {
    await render({ data: items });
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
  });
});

describe('pagination: review fixes', () => {
  it('rows on a later page announce their position in the whole list', async () => {
    const ref = { current: null as DataGrid<Item> | null }; // Angular
    const { fixture } = await render({ data: items, pagination: true }, ref);
    act(() => ref.current!.setPagination({ pageIndex: 1 }));
    await fixture.whenStable(); // Angular
    const grid = screen.getByRole('grid');
    expect(grid.getAttribute('aria-rowcount')).toBe('61');
    const row = document.querySelector('[data-row-id="r25"]')!;
    expect(row.getAttribute('aria-rowindex')).toBe('27');
  });

  it('a new page size forgets the cursors learnt with the old one', async () => {
    const calls: FetchPageParams[] = [];
    const fetchPage = vi.fn(async (p: FetchPageParams) => {
      calls.push(p);
      return { rows: items.slice(p.pageIndex * p.pageSize, (p.pageIndex + 1) * p.pageSize), nextCursor: `size${p.pageSize}-page${p.pageIndex + 1}`, totalCount: 60 };
    });
    const { grid } = renderHeadless({ pagination: true, data: undefined, fetchPage, pageSize: 10 });
    for (const i of [1, 2, 3]) {
      await act(async () => grid().pagination!.setPagination({ pageIndex: i }));
    }
    await act(async () => grid().pagination!.setPagination({ pageSize: 25 }));
    await act(async () => grid().pagination!.setPagination({ pageIndex: 2 }));
    expect(calls.at(-1)).toMatchObject({ pageIndex: 2, pageSize: 25, pageParam: undefined });
  });

  it('while a server page loads, the page count and row count stay', async () => {
    let release: (() => void) | undefined;
    const fetchPage = vi.fn(
      (p: FetchPageParams) =>
        new Promise<FetchPageResult<Item>>((resolve) => {
          const result = { rows: items.slice(p.pageIndex * 25, (p.pageIndex + 1) * 25), nextCursor: `c${p.pageIndex + 1}`, totalCount: 60 };
          if (p.pageIndex === 0) resolve(result);
          else release = () => resolve(result);
        }),
    );
    const { fixture } = await render({ fetchPage, pagination: true });
    const pager = () => screen.getByRole('navigation', { name: 'Pagination' });
    await waitFor(() => expect(pager().textContent).toContain('Page 1 of 3'));
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await fixture.whenStable(); // Angular
    expect(pager().textContent).toContain('Page 2 of 3');
    expect(pager().textContent).toContain('26–50 of 60');
    expect(screen.getByRole('button', { name: 'Last page' })).toBeInTheDocument();
    await act(async () => release!());
    await fixture.whenStable(); // Angular
    expect(pager().textContent).toContain('26–50 of 60');
  });
});

describe('pagination: Angular', () => {
  // Review Focus 4: React's range math gives "0–0" with no rows; every page button is disabled.
  it('an empty grid shows an empty range and disables the page buttons', async () => {
    await render({ data: [], pagination: true });
    const pager = screen.getByRole('navigation', { name: 'Pagination' });
    expect(pager.textContent).toContain('0–0 of 0');
    for (const name of ['First page', 'Previous page', 'Next page', 'Last page']) {
      const b = screen.queryByRole('button', { name }) as HTMLButtonElement | null;
      if (b) expect(b.disabled).toBe(true);
    }
  });
});
