import { TestBed } from '@angular/core/testing'; // Angular
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query';
import { describe, expect, it, vi } from 'vitest';
import { injectGridInfiniteQuery } from '../../angular-query/public-api';
import type { FetchPageParams } from '../../src/lib';
import { act, renderHook, waitFor } from '../helpers/renderHook'; // Angular

describe('useGridInfiniteQuery', () => {
  it('passes each page its pageIndex, also when React Query refetches every page', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    TestBed.configureTestingModule({ providers: [provideTanStackQuery(() => client)] }); // Angular: the wrapper
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: [{ id: String(p.pageIndex) }], nextCursor: { after: p.pageIndex } }));
    const { result } = renderHook(() => injectGridInfiniteQuery<{ id: string }>(() => ({ queryKey: ['t'], fetchPage })));
    await waitFor(() => expect(result.current.dataSource().rows).toHaveLength(1));
    act(() => result.current.dataSource().fetchNextPage());
    await waitFor(() => expect(result.current.dataSource().rows).toHaveLength(2));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1]);
    // A refetch reloads page 0 then page 1 again, with cursors rebuilt as new objects.
    act(() => result.current.dataSource().retry());
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(4));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1, 0, 1]);
  });
});
