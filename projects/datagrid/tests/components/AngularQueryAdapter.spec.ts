// Angular-only: behaviour of `injectGridInfiniteQuery` that React's single adapter test leaves out.
import { ChangeDetectionStrategy, Component, Injector, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query';
import { fireEvent, screen } from '@testing-library/dom';
import { render } from '@testing-library/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { injectGridInfiniteQuery } from '../../angular-query/public-api';
import { DataGrid } from '../../src/lib/DataGrid';
import type { FetchPageParams, GridColumnDef } from '../../src/lib';
import { act, renderHook, waitFor } from '../helpers/renderHook';

interface Item {
  id: string;
  name: string;
}

let client: QueryClient;
beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  TestBed.configureTestingModule({ providers: [provideTanStackQuery(() => client)] });
});

const pageOf = (p: FetchPageParams) => ({ rows: [{ id: `${p.pageIndex}`, name: `n${p.pageIndex}` }], nextCursor: p.pageIndex + 1 });

describe('injectGridInfiniteQuery', () => {
  it('a sort change refetches from page 1 with the new sort, dropping the old pages', async () => {
    const fetchPage = vi.fn(async (p: FetchPageParams) => pageOf(p));
    const { result } = renderHook(() => injectGridInfiniteQuery<Item>(() => ({ queryKey: ['s'], fetchPage })));
    await waitFor(() => expect(result.current.dataSource().rows).toHaveLength(1));
    act(() => result.current.dataSource().fetchNextPage());
    await waitFor(() => expect(result.current.dataSource().rows).toHaveLength(2));
    act(() => result.current.gridHandlers.sortChange([{ id: 'name', desc: true }]));
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(3));
    expect(fetchPage.mock.calls[2]![0]).toMatchObject({ pageIndex: 0, pageParam: undefined, sorting: [{ id: 'name', desc: true }] });
    await waitFor(() => expect(result.current.dataSource().isFetching).toBe(false));
    expect(result.current.dataSource().rows).toHaveLength(1);
    expect(result.current.query().sorting).toEqual([{ id: 'name', desc: true }]);
  });

  it('a filter change refetches with the filters and the quick filter', async () => {
    const fetchPage = vi.fn(async (p: FetchPageParams) => pageOf(p));
    const { result } = renderHook(() => injectGridInfiniteQuery<Item>(() => ({ queryKey: ['f'], fetchPage })));
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(1));
    const filters = [{ id: 'name', value: { kind: 'text' as const, op: 'contains' as const, value: 'a' } }];
    act(() => result.current.gridHandlers.filterChange({ filters, globalFilter: 'x' }));
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    expect(fetchPage.mock.calls[1]![0]).toMatchObject({ pageIndex: 0, columnFilters: filters, globalFilter: 'x' });
  });

  it('fetchNextPage while a page is loading fetches it once', async () => {
    let release!: () => void;
    const fetchPage = vi.fn(async (p: FetchPageParams) => {
      if (p.pageIndex === 1) await new Promise<void>((r) => (release = r));
      return pageOf(p);
    });
    const { result } = renderHook(() => injectGridInfiniteQuery<Item>(() => ({ queryKey: ['once'], fetchPage })));
    await waitFor(() => expect(result.current.dataSource().rows).toHaveLength(1));
    act(() => result.current.dataSource().fetchNextPage());
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    act(() => result.current.dataSource().fetchNextPage());
    act(() => result.current.dataSource().fetchNextPage());
    release();
    await waitFor(() => expect(result.current.dataSource().rows).toHaveLength(2));
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it('a signal read in the options re-keys the query', async () => {
    const tenant = signal('a');
    const fetchPage = vi.fn(async (p: FetchPageParams) => pageOf(p));
    renderHook(() => injectGridInfiniteQuery<Item>(() => ({ queryKey: ['tenant', tenant()], fetchPage })));
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(1));
    act(() => tenant.set('b'));
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    expect(client.getQueryCache().findAll({ queryKey: ['tenant', 'b'] })).toHaveLength(1);
  });

  it('outside an injection context it throws NG0203, and runs with an injector', () => {
    const fetchPage = vi.fn(async (p: FetchPageParams) => pageOf(p));
    expect(() => injectGridInfiniteQuery<Item>(() => ({ queryKey: ['x'], fetchPage }))).toThrow(/NG0203/);
    const q = injectGridInfiniteQuery<Item>(() => ({ queryKey: ['x'], fetchPage }), TestBed.inject(Injector));
    expect(q.dataSource().rows).toEqual([]);
  });

  it('drives a rendered grid: sorting a header refetches page 0 sorted', async () => {
    const fetchPage = vi.fn(async (p: FetchPageParams) => pageOf(p));
    @Component({
      imports: [DataGrid],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<gw-data-grid [columns]="columns" [getRowId]="id" [height]="300" [dataSource]="people.dataSource()"
        (sortChange)="people.gridHandlers.sortChange($event)" (filterChange)="people.gridHandlers.filterChange($event)" />`,
    })
    class Host {
      readonly columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
      readonly id = (r: Item) => r.id;
      readonly people = injectGridInfiniteQuery<Item>(() => ({ queryKey: ['grid'], fetchPage }));
    }
    await render(Host);
    expect(await screen.findByText('n0')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Name'));
    await waitFor(() => expect(fetchPage.mock.calls.some((c) => c[0].sorting[0]?.id === 'name')).toBe(true));
    const sorted = fetchPage.mock.calls.find((c) => c[0].sorting[0]?.id === 'name')!;
    expect(sorted[0].pageIndex).toBe(0);
  });
});
