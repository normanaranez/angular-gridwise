/**
 * TanStack Angular Query adapter: drives the grid's infinite loading with `injectInfiniteQuery`, so pages are cached
 * and shared like any other query. Port of React's `useGridInfiniteQuery` (`src/reactQuery.ts`).
 */
import {
  assertInInjectionContext,
  computed,
  type Injector,
  runInInjectionContext,
  type Signal,
  signal,
} from '@angular/core';
import { injectInfiniteQuery, type QueryKey } from '@tanstack/angular-query';
import type {
  ExternalDataSource,
  FetchPage,
  FetchPageResult,
  FilterItem,
  SortItem,
} from '../src/lib/types';
import type { DataQuery } from '../src/lib/features/infinite/useInfiniteRows';
import { stableStringify } from '../src/lib/features/persistence/config';

/** Options for `injectGridInfiniteQuery`. */
export interface InjectGridInfiniteQueryOptions<TData> {
  /** Base query key. The grid's sort and filters are appended, so each combination is cached separately. */
  queryKey: QueryKey;
  /** Loads one page of rows; the same function the grid's `fetchPage` input takes. */
  fetchPage: FetchPage<TData>;
  /** Rows per page. @default 100 */
  pageSize?: number;
  /** Angular Query `staleTime` for the pages. Default: Angular Query's own default. */
  staleTime?: number;
}

/** What `injectGridInfiniteQuery` returns. */
export interface GridInfiniteQuery<TData> {
  /** Bind to `<gw-data-grid [dataSource]="q.dataSource()">`. */
  dataSource: Signal<ExternalDataSource<TData>>;
  /** Bind to the grid's `(sortChange)` and `(filterChange)` outputs, so sort and filter changes refetch from page 1. */
  gridHandlers: {
    sortChange: (sorting: SortItem[]) => void;
    filterChange: (event: { filters: FilterItem[]; globalFilter: string }) => void;
  };
  /** The sort and filters the current query was made with. */
  query: Signal<DataQuery>;
}

/**
 * Loads server rows for the grid with Angular Query's `injectInfiniteQuery`. Bind `dataSource()` to the grid's
 * `dataSource` input and `gridHandlers` to its `sortChange` and `filterChange` outputs.
 *
 * Call it in an injection context (a field initializer or constructor), or pass an `injector`. The options function
 * runs reactively like `injectInfiniteQuery`'s: signals read in it (in `queryKey`, say) re-key the query.
 *
 * Under server rendering, Angular Query fetches page 0 on the server (unlike the grid's own `fetchPage` input), so a
 * `fetchPage` that needs the browser (relative URLs, `window`) should check `isPlatformBrowser` first.
 */
export function injectGridInfiniteQuery<TData>(
  options: () => InjectGridInfiniteQueryOptions<TData>,
  injector?: Injector,
): GridInfiniteQuery<TData> {
  if (!injector) assertInInjectionContext(injectGridInfiniteQuery);
  const query = signal<DataQuery>({
    sorting: [],
    columnFilters: [],
    globalFilter: '',
    grouping: [],
  });

  // Angular Query doesn't say which page a cursor is for, so remember it from the page that returned the cursor.
  const pageOfCursor = new Map<string, number>();
  const inject = <R>(fn: () => R): R => (injector ? runInInjectionContext(injector, fn) : fn());
  const result = inject(() =>
    injectInfiniteQuery(() => {
      const { queryKey, fetchPage, pageSize = 100, staleTime } = options();
      const q = query();
      return {
        queryKey: [...queryKey, q],
        queryFn: async ({
          pageParam,
          signal: abort,
        }: {
          pageParam: unknown;
          signal: AbortSignal;
        }): Promise<FetchPageResult<TData>> => {
          const pageIndex =
            pageParam === undefined ? 0 : (pageOfCursor.get(stableStringify(pageParam)) ?? 0);
          const page = await fetchPage({
            pageParam,
            pageIndex,
            pageSize,
            sorting: q.sorting,
            columnFilters: q.columnFilters,
            globalFilter: q.globalFilter,
            grouping: q.grouping,
            groupKeys: [],
            signal: abort,
          });
          if (page.nextCursor != null)
            pageOfCursor.set(stableStringify(page.nextCursor), pageIndex + 1);
          return page;
        },
        initialPageParam: undefined as unknown,
        getNextPageParam: (last: FetchPageResult<TData>) =>
          last.nextCursor === null ? undefined : last.nextCursor,
        ...(staleTime === undefined ? {} : { staleTime }),
      };
    }),
  );

  const rows = computed(() => result.data()?.pages.flatMap((p) => p.rows) ?? []);
  const dataSource = computed<ExternalDataSource<TData>>(() => {
    const pages = result.data()?.pages;
    const totalCount = pages?.[pages.length - 1]?.totalCount;
    const hasNextPage = result.hasNextPage();
    return {
      rows: rows(),
      hasNextPage,
      isFetching: result.isFetching(),
      isLoading: result.isLoading(),
      error: result.error(),
      fetchNextPage: () => {
        // Read live, not from this snapshot: the grid can call twice before the next one is computed.
        if (result.hasNextPage() && !result.isFetchingNextPage()) void result.fetchNextPage();
      },
      retry: () => void result.refetch(),
      ...(totalCount === undefined ? {} : { totalCount }),
    };
  });

  return {
    dataSource,
    gridHandlers: {
      sortChange: (sorting) => query.update((q) => ({ ...q, sorting })),
      filterChange: ({ filters, globalFilter }) =>
        query.update((q) => ({ ...q, columnFilters: filters, globalFilter })),
    },
    query: query.asReadonly(),
  };
}
