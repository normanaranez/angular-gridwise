import { computed, DestroyRef, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { injectDebouncer, injectThrottler } from '@tanstack/angular-pacer';
import {
  functionalUpdate,
  injectTable,
  type AngularTable,
  type CellSelectionState,
  type ColumnFiltersState,
  type ColumnPinningState,
  type ColumnSizingState,
  type ColumnVisibilityState,
  type ExpandedState,
  type GroupingState,
  type RowData,
  type SortingState,
  type Updater,
  type columnResizingState,
} from '@tanstack/angular-table';
import type {
  Align,
  AlignmentConfig,
  DataGridProps,
  Density,
  FilterItem,
  GridColumnDef,
  GridConfig,
  GridRow,
  PinSide,
} from '../types';
import { gridFeatures, type GridFeatures } from './features';
import {
  buildTreeFromDefs,
  getDefaultAlignment,
  indexColumnDefs,
  isRenamable,
  isSystemColumn,
  asShape,
  prepareColumnDefs,
  type ColumnInfo,
} from './columns';
import {
  CONFIG_VERSION,
  countSelected,
  createOverlayStore,
  getLeafIds,
  getPinSide,
  getRootId,
  indexTree,
  normalizeFilter,
  isServerGroupOpen,
  isServerNode,
  mergeBounds,
  mergeLocale,
  moveColumn as moveColumnInTree,
  orderTree,
  pinColumn as pinColumnInTree,
  sanitizeConfig,
  setColumnLabel,
  setRowsSelected,
  setTreeRowSelected,
  stableStringify,
  treeCheckState,
  valuesEqual,
  type ColumnFilterValue,
  type ColumnNode,
  type ConfigDefaults,
  type GridLocale,
  type OverlayEntry,
} from '@gridwise/core';
import { injectGridConfig, type GridConfigApi } from '../features/persistence/useGridConfig';
import { injectViews, type ViewsApi } from '../features/persistence/views';
import { injectInfiniteRows, type DataQuery, type InfiniteStatus } from '../features/infinite/useInfiniteRows';
import { injectRowSelection, type RowSelectionApi } from '../features/selection/useRowSelection';
import { groupCheckState, groupLeafIds } from '../features/grouping/groupSelection';
import { injectServerGroups, type ServerGroupsApi } from '../features/grouping/useServerGroups';
import { injectWarnOnce } from './warnOnce';
import { injectTreeColumns, injectTreeModel, type TreeState } from '../features/tree/useTreeData';
import type { GridEditingApi, GridHistory, GridPaginationApi, PaginationState, SelectionState } from '../types';
import { injectCellEditing, type EditingInternal, type RangeContext } from '../features/editing/useCellEditing';

/** Props only the styled `<DataGrid>` reads: with `injectDataGrid` you render (and size, and wire up) your own markup. */
export type DataGridUiProps =
  | 'theme'
  | 'colorMode'
  | 'classNames'
  | 'height'
  | 'showToolbar'
  | 'toolbar'
  | 'sidebar'
  | 'showGroupPanel'
  | 'groupPanelSize'
  | 'groupPanelHeight'
  | 'showFooterTotals'
  | 'showSelectionSummary'
  | 'floatingFilters'
  | 'filterConditions'
  | 'dateFilterPresets'
  | 'exportDefaults'
  | 'checkboxSelection'
  | 'copyHeaders'
  | 'hotkeys'
  | 'loadingState'
  | 'emptyState'
  | 'errorState'
  | 'getContextMenuItems'
  | 'getFilterOptions'
  | 'onExport'
  | 'onRenderError'
  | 'onRowClick'
  | 'onRowDoubleClick'
  | 'onCellClick'
  | 'onCellContextMenu'
  | 'onScrollEnd'
  | 'loadMoreThreshold'
  | 'detailHeight'
  | 'detailExpandMode'
  | 'onDetailExpandedChange';

export type InjectDataGridOptions<TData extends RowData> = Omit<DataGridProps<TData>, DataGridUiProps> & {
  /** Display-only columns prepended and pinned to the start (e.g. the checkbox column). */
  systemColumns?: GridColumnDef<TData>[];
};

/** Loading state of the grid's rows, the same shape for client, server and external data (`grid.data`). */
export interface DataState {
  /** `'loading'` for the first page, `'loadingMore'` for later ones, `'error'` after a failure. Client data is always `'success'`. */
  status: InfiniteStatus;
  /** The last loading error, or a falsy value. */
  error: unknown;
  /** Whether more rows can be loaded. Always `false` for client data. */
  hasNextPage: boolean;
  /** A request is in flight. */
  isFetching: boolean;
  /** Total rows if known: the data length on the client, the server's `totalCount` otherwise. */
  totalCount: number | undefined;
  /** The rows come from `fetchPage` or `dataSource`. */
  isServer: boolean;
  /** Loads the next page. Does nothing for client data. */
  fetchNextPage: () => void;
  /** Loads again after an error. */
  retry: () => void;
  /** Reloads the server rows from the first page. Does nothing for client data. */
  refresh: () => void;
}

/** Layout actions for headless UIs (`grid.actions`). Each change goes through the config, so it can be undone. */
export interface GridActions {
  /**
   * Moves a column (or column group) to where `overId` is. Returns `false` when the move isn't allowed (a locked or
   * unmovable column, or a different parent group).
   */
  moveColumn: (activeId: string, overId: string) => boolean;
  /** Whether the user may drag this column (`movable` isn't `false` and it isn't `lockPosition`). */
  canMoveColumn: (id: string) => boolean;
  /** Pins a column (or group) to a side, or unpins it with `false`. */
  pinColumn: (id: string, side: PinSide | false) => void;
  /** Steps a column's pinning: unpinned → left → right → unpinned. */
  cyclePin: (id: string) => void;
  /** The side a column is pinned to, or `false`. */
  getPinSide: (id: string) => PinSide | false;
  /** Sets a column's cell or header alignment. */
  setAlign: (id: string, target: 'cell' | 'header', align: Align) => void;
  /** A column's current cell and header alignment, including defaults. */
  getAlign: (id: string) => Required<AlignmentConfig>;
  /** Shows or hides columns. Groups apply to their leaf columns; columns with `hideable: false` aren't hidden. */
  setVisibility: (ids: string[], visible: boolean) => void;
  /** Sets a column's filter; `undefined` clears it. */
  setColumnFilter: (id: string, value: ColumnFilterValue | undefined) => void;
  /** Clears every column filter and the quick search. */
  clearFilters: () => void;
  /** Sets the quick search text. */
  setGlobalFilter: (value: string) => void;
  /** Replaces the sorting. */
  setSorting: (sorting: SortingState) => void;
  /** Opens or closes the sidebar; toggles it when `open` is omitted. Not recorded for undo. */
  toggleSidebar: (open?: boolean) => void;
  /** Sets the row density. */
  setDensity: (density: Density) => void;
  /** Sets the grouped column ids, outermost first; `[]` ungroups. */
  setGrouping: (grouping: string[]) => void;
  /** Sets the width of the given columns, in pixels. Other columns keep theirs. */
  setColumnSizes: (sizes: Record<string, number>) => void;
  /**
   * Gives a column (or column group) another title; `undefined` or an empty one restores the original. Works without
   * `columnRenaming`, which is about the grid's own UI. Does nothing for a column that isn't renamable (`meta.renamable`).
   */
  renameColumn: (id: string, label: string | undefined) => void;
  /** Resets a column's (or group's) title, width, visibility, alignment and pinning to the defaults. */
  resetColumn: (id: string) => void;
  /** Resets the whole layout, like `ref.resetConfig()`. */
  resetColumns: () => void;
}

/** What `injectDataGrid` returns: the grid's state and actions, for rendering your own markup. */
export interface DataGridInstance<TData extends RowData> {
  /** The underlying TanStack Table instance. */
  table: AngularTable<GridFeatures, TData>;
  /**
   * The rows to render, in display order: data rows plus group rows when grouped. Collapsed rows are left out. With
   * `pagination`, only the current page's rows.
   */
  rows: GridRow<TData>[];
  /** Pagination state and actions, or null without `pagination` (or with `fetchGroups` / `dataSource`). */
  pagination: GridPaginationApi | null;
  /** The current layout. */
  config: GridConfig;
  /** Layout state and actions. Undo and redo are in `history`. */
  configApi: GridConfigApi;
  /** Undo and redo for edits and layout changes, on one timeline. */
  history: GridHistory;
  /** Column hierarchy in the current display order. */
  columnTree: ColumnNode[];
  /** Every column and column group by id, as nodes of `columnTree`. */
  columnIndex: Map<string, ColumnNode>;
  /** A column's definition details (label, meta, parent group), or undefined for an unknown id. */
  getColumnInfo: (id: string) => ColumnInfo | undefined;
  /** A column's plain-text label: the title the user gave it, else `meta.label`, else a string `header`, else the id. */
  getLabel: (id: string) => string;
  /** Loading state and actions for the rows. */
  data: DataState;
  /** Row selection state and actions. */
  selection: RowSelectionApi & {
    /** How many rows are selected; undefined when every row is selected and the server total is unknown. */
    count: number | undefined;
    /** The selected rows' data (on the server, only the loaded rows). */
    selectedRows: () => TData[];
    /** Checkbox state; with tree data a parent is `mixed` when some of its rows are selected. */
    checkState: (id: string) => 'checked' | 'mixed' | 'unchecked';
  };
  /** Tree data state, or null when `treeData` isn't set. */
  tree: (TreeState<TData> & { expandAll: () => void; collapseAll: () => void }) | null;
  /** Every selectable data row id: all tree nodes, all filtered rows when grouped (collapsed ones too), else the rows. */
  allRowIds: string[];
  /** True for a group header row. */
  isGroupRow: (row: GridRow<TData>) => boolean;
  /** Server grouping state (`fetchGroups` + `fetchPage` while grouped), else null. */
  serverGroups: Omit<ServerGroupsApi<TData>, 'tree'> | null;
  /** Row grouping is available (off with `treeData` or `renderDetail`). */
  groupingEnabled: boolean;
  /** Rows are currently grouped. */
  grouped: boolean;
  /** Layout actions: move, pin, align, hide, filter, sort, group and reset columns. */
  actions: GridActions;
  /** Saved views: the list, the active one, and actions to apply, save, rename or delete them. */
  views: ViewsApi;
  /** The UI text in use: English merged with the `locale` option. */
  locale: GridLocale;
  /** The options `injectDataGrid` was called with. */
  options: InjectDataGridOptions<TData>;
  /** Cell editing state and actions. */
  editing: GridEditingApi<TData>;
}


const EMPTY: never[] = [];
const noop = () => undefined;
/**
 * Angular: a command (an action, a selection change) runs untracked, so an app `effect` that calls it doesn't come to
 * depend on the grid state the command reads, and its own write can't re-run it. Queries (getters, `checkState`,
 * `getAlign`…) stay tracked.
 */
const command = <A extends unknown[], R>(fn: (...args: A) => R) => (...args: A): R => untracked(() => fn(...args));

/**
 * The grid's logic without any markup: column model and rules, config with
 * undo/redo and persistence, data loading, sorting, filtering, selection and
 * saved views. `DataGrid` renders this; the headless entry exports it as is.
 *
 * Angular port of React's `useDataGrid`: options come as a function (read it inside, like an `input()` signal), and
 * every field of the result reads the grid's current state, so templates, `computed` and `effect` follow it.
 * Read members off the instance (`grid.rows`): destructuring (`const { rows } = grid`) copies today's value.
 */
export function injectDataGrid<TData extends RowData>(options: () => InjectDataGridOptions<TData>): DataGridInstance<TData> {
  const opts = computed(options);
  // Angular: React destructures these on every render; here each is read from the latest options.
  const fetchPage = computed(() => opts().fetchPage);
  const dataSource = computed(() => opts().dataSource);
  const pageSize = computed(() => opts().pageSize ?? 100);
  const getRowId = (row: TData, index: number) => untracked(opts).getRowId(row, index);
  const selectionMode = computed(() => opts().selectionMode ?? 'none');
  const systemColumns = computed(() => opts().systemColumns);
  const storage = computed(() => opts().storage);
  const storageKey = computed(() => opts().storageKey ?? 'datagrid');
  const configVersion = computed(() => opts().configVersion ?? CONFIG_VERSION);

  const isServer = computed(() => !!fetchPage() || !!dataSource());
  const manualSorting = computed(() => opts().manualSorting ?? isServer());
  const manualFiltering = computed(() => opts().manualFiltering ?? isServer());
  const locale = computed(() => mergeLocale(opts().locale));
  // Edited values by row and column id; editable columns read through it.
  const overlay = createOverlayStore();
  // Angular: React re-renders on every overlay change (useSyncExternalStore); this signal is what changes.
  const overlayVersion = signal(overlay.version);
  inject(DestroyRef).onDestroy(overlay.subscribe(() => overlayVersion.set(overlay.version)));
  // Tree data adds its own column and wraps the others' accessors.
  const treeColumns = injectTreeColumns(() => opts().columns, () => opts().treeData, locale);
  const columns = computed(() => treeColumns.columns);

  /* ----------------------------- column model ----------------------------- */

  const shapes = computed(() => columns().map(asShape));
  const tree = computed(() => buildTreeFromDefs(shapes()));
  const columnInfo = computed(() => indexColumnDefs(shapes()));
  // Built-in columns (checkbox, expand) aren't in the user's tree but still carry meta (e.g. align).
  const systemInfo = computed(() => indexColumnDefs((systemColumns() ?? []).map(asShape)));
  const systemIds = computed(() => (systemColumns() ?? []).map((c) => asShape(c).id ?? ''));

  const defaults = computed((): ConfigDefaults => {
    const visibility: Record<string, boolean> = {};
    return {
      tree: tree(),
      alignment: {},
      columnVisibility: visibility,
      density: opts().initialConfig?.density ?? 'standard',
      sidebarOpen: opts().initialConfig?.sidebarOpen ?? false,
      version: configVersion(),
    };
  });

  // One counter orders layout and edit undo steps on a single timeline.
  let seq = 0;
  const nextSeq = () => ++seq;
  const clearEditRedo = { current: null } as { current: (() => void) | null };
  const configApi = injectGridConfig(() => {
    const o = opts();
    const store = storage();
    return {
      defaults: defaults(),
      ...(o.initialConfig ? { initialConfig: o.initialConfig } : {}),
      ...(o.config ? { config: o.config } : {}),
      ...(o.onConfigChange ? { onConfigChange: o.onConfigChange } : {}),
      ...(store ? { storage: store } : {}),
      storageKey: storageKey(),
      ...(o.migrate ? { migrate: o.migrate } : {}),
      nextSeq,
      onPush: () => clearEditRedo.current?.(),
    };
  });
  const config = computed(() => configApi.config);
  const update = configApi.update;
  // Angular: React's refs hold the latest render's values; these read the current state.
  const configRef = {
    get current() {
      return config();
    },
  };

  const orderedTree = computed(() => orderTree(tree(), config().columnOrder));
  const columnIndex = computed(() => indexTree(orderedTree()));

  /* ------------------------------- data ---------------------------------- */

  const groupingEnabled = computed(() => !opts().treeData && !opts().renderDetail);
  const activeGrouping = computed(() => (groupingEnabled() ? (config().grouping ?? EMPTY) : EMPTY) as string[]);

  const query = computed(
    (): DataQuery => ({
      sorting: config().sorting,
      columnFilters: config().columnFilters,
      globalFilter: config().globalFilter ?? '',
      grouping: activeGrouping(),
    }),
  );
  // Pagination: the page goes back to the first one whenever the query changes.
  const paginated = computed(() => !!opts().pagination && !opts().fetchGroups && !dataSource());
  injectWarnOnce(
    () => !!opts().pagination && !paginated(),
    () => '[angular-gridwise] `pagination` is ignored with `fetchGroups` or `dataSource`, which keep infinite scroll.',
  );
  const pageQueryKey = computed(() => stableStringify(query()));
  // Angular: React resets the page while rendering when the query key changes (only when paginated; without pagination
  // the page index is never read); a linked signal does the same.
  const page = linkedSignal<string, { pageIndex: number; pageSize: number }>({
    source: pageQueryKey,
    computation: (_key, prev) => ({ pageIndex: 0, pageSize: prev?.value.pageSize ?? untracked(opts).pageSize ?? 25 }),
  });
  const setPage = (next: { pageIndex: number; pageSize: number } | ((s: { pageIndex: number; pageSize: number }) => { pageIndex: number; pageSize: number })) =>
    page.update((s) => (typeof next === 'function' ? next(s) : next));
  const expanded = signal<ExpandedState>({});
  const setExpanded = (next: Updater<ExpandedState>) => expanded.update((prev) => functionalUpdate(next, prev));
  // Server grouping: lazy group levels from fetchGroups; without it, grouped server data groups the loaded rows.
  const serverGrouping = computed(() => activeGrouping().length > 0 && !!opts().fetchGroups && !!fetchPage());
  const serverGroups = injectServerGroups<TData>(() => ({
    enabled: serverGrouping(),
    fetchGroups: opts().fetchGroups,
    fetchPage: fetchPage(),
    grouping: activeGrouping(),
    query: query(),
    pageSize: pageSize(),
    defaultExpanded: opts().groupDefaultExpanded ?? 0,
    expanded: expanded(),
    setExpanded,
    stuckCursorMessage: locale().serverCursorStuck,
  }));
  injectWarnOnce(
    () => activeGrouping().length > 0 && !!fetchPage() && !opts().fetchGroups,
    () => '[angular-gridwise] Grouping server data without `fetchGroups` groups only the loaded rows. Pass `fetchGroups` to group on the server.',
  );
  const infinite = injectInfiniteRows<TData>(() => ({
    fetchPage: fetchPage(),
    pageSize: paginated() ? page().pageSize : pageSize(),
    query: query(),
    enabled: !serverGrouping(),
    stuckCursorMessage: locale().serverCursorStuck,
    ...(paginated() ? { paged: { pageIndex: page().pageIndex } } : {}),
  }));

  const rowsData = computed((): TData[] => {
    const source = dataSource();
    if (source) return source.rows;
    if (fetchPage()) return infinite.rows;
    return (opts().data ?? EMPTY) as TData[];
  });

  const data = computed((): DataState => {
    const source = dataSource();
    if (source) {
      return {
        status: source.error ? 'error' : source.isLoading ? 'loading' : source.isFetching ? 'loadingMore' : 'success',
        error: source.error,
        hasNextPage: source.hasNextPage,
        isFetching: source.isFetching,
        totalCount: source.totalCount,
        isServer: true,
        fetchNextPage: source.fetchNextPage,
        retry: source.retry,
        refresh: source.retry,
      };
    }
    const server = serverGroups();
    if (server) {
      return {
        status: server.status,
        error: server.error,
        hasNextPage: false,
        isFetching: server.isFetching,
        totalCount: server.totalCount,
        isServer: true,
        fetchNextPage: noop,
        retry: () => server.retry(),
        refresh: () => server.retry(),
      };
    }
    if (fetchPage()) {
      return {
        status: infinite.status,
        error: infinite.error,
        hasNextPage: infinite.hasNextPage,
        isFetching: infinite.isFetching,
        totalCount: infinite.totalCount,
        isServer: true,
        fetchNextPage: infinite.fetchNextPage,
        retry: infinite.retry,
        refresh: infinite.refresh,
      };
    }
    return {
      status: 'success',
      error: null,
      hasNextPage: false,
      isFetching: false,
      totalCount: opts().data?.length,
      isServer: false,
      fetchNextPage: noop,
      retry: noop,
      refresh: noop,
    };
  });

  /* --------------------------- transient state --------------------------- */

  const columnResizing = signal<columnResizingState>({
    columnSizingStart: [],
    deltaOffset: null,
    deltaPercentage: null,
    isResizingColumn: false,
    startOffset: null,
    startSize: null,
  });
  const cellSelection = signal<CellSelectionState>([]);

  /* ------------------------------ tree data ------------------------------ */

  const treeState = injectTreeModel<TData>(() => ({
    kind: treeColumns.kind,
    data: rowsData(),
    optionsRef: treeColumns.optionsRef,
    treeRef: treeColumns.treeRef,
    getRowId,
    columns: columns(),
    clientFiltering: !manualFiltering(),
    columnFilters: config().columnFilters,
    globalFilter: config().globalFilter ?? '',
    setExpanded,
  }));
  const treeStateRef = {
    get current() {
      return treeState();
    },
  };
  const serverGroupsRef = {
    get current() {
      return serverGroups();
    },
  };

  /* ------------------------------ handlers ------------------------------- */

  const stripSystem = (ids: string[]) => ids.filter((id) => !isSystemColumn(id));

  const onSortChange = (sorting: SortingState) => untracked(opts).onSortChange?.(sorting);
  const onFilterChange = (filters: FilterItem[], globalFilter: string) => untracked(opts).onFilterChange?.(filters, globalFilter);
  const onColumnVisibilityChange = (visibility: Record<string, boolean>) => untracked(opts).onColumnVisibilityChange?.(visibility);
  const onColumnPinningChange: NonNullable<DataGridProps<TData>['onColumnPinningChange']> = (...a) =>
    untracked(opts).onColumnPinningChange?.(...a);
  const onColumnOrderChange: NonNullable<DataGridProps<TData>['onColumnOrderChange']> = (...a) => untracked(opts).onColumnOrderChange?.(...a);

  const setSortingConfig = (updater: Updater<SortingState>) => {
    const next = functionalUpdate(updater, configRef.current.sorting);
    update((c) => ({ ...c, sorting: next }), { type: 'sort', sorting: next });
    onSortChange?.(next);
  };

  const setFiltersConfig = (updater: Updater<ColumnFiltersState>) => {
    const prev = configRef.current.columnFilters;
    // normalizeFilter returns undefined for an unfinished filter and for anything that isn't a ColumnFilterValue.
    const next = functionalUpdate(updater, prev).flatMap((f): FilterItem[] => {
      const value = normalizeFilter(f.value as ColumnFilterValue);
      return value ? [value === f.value ? (f as FilterItem) : { ...f, value }] : [];
    });
    const changed =
      next.find((f) => prev.find((p) => p.id === f.id)?.value !== f.value) ??
      prev.find((p) => !next.some((f) => f.id === p.id));
    update((c) => ({ ...c, columnFilters: next }), {
      type: 'filter',
      columnId: changed?.id ?? null,
      value: changed ? next.find((f) => f.id === changed.id)?.value : undefined,
    });
    onFilterChange?.(next, configRef.current.globalFilter ?? '');
  };

  const setGlobalFilterConfig = (updater: Updater<unknown>) => {
    const raw = functionalUpdate(updater, configRef.current.globalFilter ?? '');
    const next = typeof raw === 'string' ? raw : '';
    if (next === (configRef.current.globalFilter ?? '')) return;
    update((c) => ({ ...c, globalFilter: next }), { type: 'globalFilter', value: next }, { coalesceKey: 'search' });
    onFilterChange?.(configRef.current.columnFilters, next);
  };

  const emitResize = injectDebouncer(
    (sizing: Record<string, number>) => {
      untracked(opts).onColumnSizingChange?.(sizing);
    },
    { wait: 200 },
  );
  const commitSizing = (next: ColumnSizingState) => {
    const ids = Object.keys(next).filter((id) => next[id] !== configRef.current.columnSizing[id]);
    update((c) => ({ ...c, columnSizing: next }), { type: 'resize', columnIds: ids }, { coalesceKey: 'resize' });
    emitResize.maybeExecute(next);
  };
  // Resizing fires on every pointer move: throttle commits to one per frame.
  const throttledSizing = injectThrottler(commitSizing, { wait: 16, leading: true, trailing: true });
  const setSizingConfig = (updater: Updater<ColumnSizingState>) =>
    throttledSizing.maybeExecute(functionalUpdate(updater, configRef.current.columnSizing));

  const setVisibilityConfig = (updater: Updater<ColumnVisibilityState>) => {
    const prev = configRef.current.columnVisibility;
    const next = functionalUpdate(updater, prev);
    const changed = Object.keys(next).filter((id) => (next[id] ?? true) !== (prev[id] ?? true));
    if (changed.length === 0) return;
    const visible = next[changed[0] as string] ?? true;
    update((c) => ({ ...c, columnVisibility: next }), { type: 'visibility', columnIds: changed, visible });
    onColumnVisibilityChange?.(next);
  };

  const setOrderConfig = (updater: Updater<string[]>) => {
    const next = stripSystem(functionalUpdate(updater, configRef.current.columnOrder));
    update((c) => ({ ...c, columnOrder: next }), { type: 'order', columnId: '', from: -1, to: -1 });
  };

  const setPinningConfig = (updater: Updater<ColumnPinningState>) => {
    const prev = configRef.current.columnPinning;
    const next = functionalUpdate(updater, { start: [...systemIds(), ...prev.left], end: prev.right });
    const pinning = { left: stripSystem(next.start), right: stripSystem(next.end) };
    update((c) => ({ ...c, columnPinning: pinning }), { type: 'pin', columnIds: [], from: false, to: false });
  };

  const setGroupingConfig = (updater: Updater<GroupingState>) => {
    const next = functionalUpdate(updater, configRef.current.grouping ?? []);
    update((c) => ({ ...c, grouping: next }), { type: 'grouping', grouping: next });
  };

  /* ------------------------------- table --------------------------------- */

  const preparedColumns = computed(() => [...(systemColumns() ?? []), ...prepareColumnDefs(columns(), overlay)]);

  const tableColumnOrder = computed(() => [...systemIds(), ...config().columnOrder]);
  const tablePinning = computed(
    (): ColumnPinningState => ({ start: [...systemIds(), ...config().columnPinning.left], end: config().columnPinning.right }),
  );

  const tableRowId = (row: TData, index: number) => {
    if (isServerNode(row)) return row.id;
    const t = untracked(treeState);
    return t ? (t.idOf(row) || getRowId(row, index)) : getRowId(row, index);
  };
  overlay.idOf = tableRowId as (row: unknown, index: number) => string;
  const baseData = computed(() => {
    const server = serverGroups();
    const t = treeState();
    return server ? (server.tree.roots as TData[]) : t ? t.visible.roots : rowsData();
  });
  // A new array whenever the overlay changes, so TanStack rebuilds the row model (and its cached values) once per edit.
  const overlayValues = computed(() => {
    overlayVersion();
    return overlay.valueVersion;
  });
  const tableData = computed(() => (overlayValues() ? [...baseData()] : baseData()));

  const table = injectTable<GridFeatures, TData>(() => {
    const o = opts();
    const hasTree = !!treeState();
    const hasServerGroups = !!serverGroups();
    const grouping = serverGrouping();
    return {
      features: gridFeatures,
      columns: preparedColumns(),
      data: tableData(),
      getRowId: tableRowId,
      ...(hasTree ? { getSubRows: (row: TData) => untracked(treeState)?.visible.children.get(row) } : {}),
      ...(hasServerGroups
        ? {
            getSubRows: (row: TData) => untracked(serverGroups)?.tree.children.get(row) as TData[] | undefined,
            getRowCanExpand: (row: GridRow<TData>) => isServerNode(row.original) && row.original.__dgServer === 'group',
          }
        : {}),
      state: {
        columnOrder: tableColumnOrder(),
        columnSizing: config().columnSizing,
        columnVisibility: config().columnVisibility,
        columnPinning: tablePinning(),
        sorting: config().sorting,
        columnFilters: config().columnFilters,
        globalFilter: config().globalFilter ?? '',
        grouping: activeGrouping(),
        columnResizing: columnResizing(),
        cellSelection: cellSelection(),
        expanded: expanded(),
      },
      onSortingChange: setSortingConfig,
      onColumnFiltersChange: setFiltersConfig,
      onGlobalFilterChange: setGlobalFilterConfig,
      onColumnSizingChange: setSizingConfig,
      onColumnVisibilityChange: setVisibilityConfig,
      onColumnOrderChange: setOrderConfig,
      onColumnPinningChange: setPinningConfig,
      onGroupingChange: setGroupingConfig,
      onColumnResizingChange: (u: Updater<columnResizingState>) => columnResizing.update((prev) => functionalUpdate(u, prev)),
      onCellSelectionChange: (u: Updater<CellSelectionState>) => cellSelection.update((prev) => functionalUpdate(u, prev)),
      onExpandedChange: setExpanded,
      manualSorting: manualSorting(),
      // With tree data the grid filters the tree itself (keeping ancestors of matches).
      manualFiltering: manualFiltering() || hasTree,
      ...(o.renderDetail && !hasTree
        ? {
            getRowCanExpand: (row: GridRow<TData>) => {
              const hasDetail = untracked(opts).hasDetail;
              return !hasDetail || !!hasDetail(row.original);
            },
          }
        : {}),
      manualGrouping: grouping,
      // "Expand all" never opens a last-level server group (that would load its rows), so it mustn't report itself open.
      ...(grouping
        ? {
            getIsRowExpanded: (row: GridRow<TData>) => {
              const n = row.original;
              const e = untracked(expanded);
              if (isServerNode(n) && n.__dgServer === 'group') return isServerGroupOpen(e, row.id, n.path, untracked(activeGrouping).length);
              return e === true || !!e[row.id];
            },
          }
        : {}),
      globalFilterFn: 'gridGlobal',
      columnResizeMode: 'onChange',
      columnResizeDirection: o.dir === 'rtl' ? 'rtl' : 'ltr',
      enableCellSelection: o.cellSelection ?? true,
      enableCellRangeSelection: true,
      enableCellSelectionDrag: true,
      enableMultiSort: true,
      sortDescFirst: false,
      isMultiSortEvent: (e: unknown) => typeof e === 'object' && e !== null && 'shiftKey' in e && e.shiftKey === true,
      autoResetCellSelection: false,
      // New data (live updates, a loaded server group) must not collapse what the user opened.
      autoResetExpanded: false,
      defaultColumn: {
        size: 150,
        minSize: 48,
        maxSize: 1000,
        ...o.defaultColumn,
      },
    };
  });

  const rows = computed(() => table.getRowModel().rows as GridRow<TData>[]);
  const pageRowCount = computed(() => (isServer() ? data().totalCount : rows().length));
  const pageCount = computed(() => {
    const count = pageRowCount();
    return count === undefined ? undefined : Math.max(1, Math.ceil(count / page().pageSize));
  });
  // Data that shrank below the current page (or a request past the end) shows the last page.
  // Angular: React stores the clamped page while rendering; the effect stores it, `pageIndex` shows it at once.
  effect(() => {
    const count = pageCount();
    const p = page();
    if (paginated() && count !== undefined && p.pageIndex > count - 1) untracked(() => setPage({ ...p, pageIndex: count - 1 }));
  });
  const pageIndex = computed(() => {
    const count = pageCount();
    return paginated() && count !== undefined ? Math.min(page().pageIndex, count - 1) : page().pageIndex;
  });
  const pageRows = computed(() => {
    const size = page().pageSize;
    return paginated() && !isServer() ? rows().slice(pageIndex() * size, (pageIndex() + 1) * size) : rows();
  });
  // Selection ranges index into the rendered rows, so on a page they must index into that page.
  const rowsRef = {
    get current() {
      return pageRows();
    },
  };

  // Data rows, without group rows. When grouped on the client, rows inside collapsed groups count too.
  const grouped = computed(() => activeGrouping().length > 0);
  // Angular: React reads table.options.manualGrouping, which is serverGrouping (above).
  const clientGrouped = computed(() => grouped() && !serverGrouping());

  // groupDefaultExpanded: open groups above that depth (-1 = all) the first time they appear,
  // so a group the user collapsed stays collapsed when the data changes.
  const groupDefaultExpanded = computed(() => opts().groupDefaultExpanded ?? 0);
  const seenGroups = new Set<string>();
  const groupedFlatRows = computed(() => (clientGrouped() ? table.getGroupedRowModel().flatRows : EMPTY) as GridRow<TData>[]);
  effect(() => {
    const depth = groupDefaultExpanded();
    const flat = groupedFlatRows();
    if (!depth) return;
    const open: Record<string, boolean> = {};
    let any = false;
    for (const r of flat) {
      if (!r.getIsGrouped() || seenGroups.has(r.id)) continue;
      seenGroups.add(r.id);
      if (depth < 0 || r.depth < depth) {
        open[r.id] = true;
        any = true;
      }
    }
    if (any) untracked(() => setExpanded((prev) => (prev === true ? prev : { ...prev, ...open })));
  });
  const leafRows = computed(() =>
    clientGrouped()
      ? (table.getFilteredRowModel().rows as GridRow<TData>[])
      : serverGroups()
        ? rows().filter((r) => !isServerNode(r.original))
        : rows(),
  );
  const leafById = computed(() => new Map(leafRows().map((r) => [r.id, r])));
  const leafByIdRef = {
    get current() {
      return leafById();
    },
  };
  const allRowIds = computed(() => {
    const t = treeState();
    return t ? t.allIds : leafRows().map((r) => r.id);
  });
  const isGroupRow = (row: GridRow<TData>) => row.getIsGrouped() || (isServerNode(row.original) && row.original.__dgServer === 'group');
  // Every checkbox asks on each render whether its row is a group, so look group rows up by id
  // (an empty map when the grid isn't grouped) instead of scanning the rows.
  const groupRows = computed(() =>
    grouped() ? new Map(rows().filter(isGroupRow).map((r) => [r.id, r])) : new Map<string, GridRow<TData>>(),
  );
  const groupRowById = (id: string) => groupRows().get(id);
  /** Ids of a group's data rows: all of them on the client, the loaded ones on the server. */
  const groupRowLeafIds = (row: GridRow<TData>): string[] => {
    const node = row.original;
    if (isServerNode(node)) {
      if (node.__dgServer !== 'group') return [];
      return (serverGroupsRef.current?.loadedRows(node.path) ?? []).map((r, i) => getRowId(r, i));
    }
    return groupLeafIds(row);
  };

  /* ------------------------------ selection ------------------------------ */

  // Server groups: loaded rows of a collapsed group aren't in the row model, but selecting the group still selects them.
  const serverRowById = computed(() => {
    const serverLoadedRows = serverGroups()?.loadedRows;
    return serverLoadedRows && opts().isRowSelectable ? new Map(serverLoadedRows().map((r, i) => [getRowId(r, i), r])) : null;
  });
  const selectableFn = (id: string) => {
    const isRowSelectable = opts().isRowSelectable;
    if (!isRowSelectable) return true;
    const loaded = serverRowById()?.get(id);
    if (loaded !== undefined) return isRowSelectable(loaded);
    const t = treeStateRef.current;
    if (t) {
      // Tree rows may be collapsed (not in `rows`); filler rows have no data to check.
      const node = t.nodeById.get(id);
      return node === undefined || t.model.fillers.has(node) ? true : isRowSelectable(node);
    }
    const row = leafByIdRef.current.get(id);
    return row ? isRowSelectable(row.original) : true;
  };
  /** Selected data rows: with tree data, every node (expanded or not), fillers excluded. */
  const selectedData = (state: SelectionState): TData[] => {
    const set = new Set(state.mode === 'all' ? state.excludedIds : state.selectedIds);
    const has = (id: string) => (state.mode === 'all' ? !set.has(id) : set.has(id));
    const t = treeStateRef.current;
    if (t) return t.model.all.filter((n) => !t.model.fillers.has(n) && has(t.idOf(n)));
    const server = serverGroupsRef.current;
    if (server) return server.loadedRows().filter((r, i) => has(getRowId(r, i)));
    const out: TData[] = [];
    for (const r of leafByIdRef.current.values()) if (has(r.id)) out.push(r.original);
    return out;
  };
  const selectionBase = injectRowSelection(() => ({
    mode: selectionMode(),
    getRowIdsAt: (i) => {
      const row = untracked(() => rowsRef.current[i]);
      if (!row) return [];
      // A collapsed group stands for its rows; an open group's rows are in the range themselves.
      if (isGroupRow(row)) return row.getIsExpanded() ? [] : groupRowLeafIds(row);
      if (isServerNode(row.original)) return [];
      return [row.id];
    },
    isSelectable: selectableFn,
    onChange: (state) => untracked(opts).onSelectionChange?.(state, untracked(() => selectedData(state))),
  }));

  // Tree data: selecting a parent selects its descendants, and parents follow their children.
  const selectDescendants = computed(() => !!treeState() && selectionMode() === 'multiple' && opts().treeData?.selectDescendants !== false);
  // Angular: React rebuilds this object when its inputs change; here each member reads the current state.
  const nodeSelectable = (n: TData) => {
    const t = treeState();
    return t ? selectableFn(t.idOf(n)) : true;
  };
  const setTree = (base: SelectionState, id: string, value: boolean): boolean => {
    const t = treeState();
    const node = t?.nodeById.get(id);
    if (!t || node === undefined || !selectableFn(id)) return false;
    selectionBase.setState(setTreeRowSelected(base, t.model, node, value, t.idOf, nodeSelectable));
    return true;
  };
  const groupLeaves = (id: string) => {
    const group = groupRowById(id);
    return group ? groupRowLeafIds(group).filter(selectableFn) : undefined;
  };
  const checkState = (id: string): 'checked' | 'mixed' | 'unchecked' => {
    const leaves = groupLeaves(id);
    if (leaves) return groupCheckState(leaves, selectionBase.isSelected);
    const t = treeState();
    const node = t?.nodeById.get(id);
    if (selectDescendants() && t && node !== undefined) {
      return treeCheckState(selectionBase.state, t.model, node, t.idOf, nodeSelectable);
    }
    return selectionBase.isSelected(id) ? 'checked' : 'unchecked';
  };
  const toggle: RowSelectionApi['toggle'] = (id, index, shiftKey) => {
    const leaves = !shiftKey ? groupLeaves(id) : undefined;
    if (leaves) {
      // A group selects or deselects all its rows, and anchors Shift-click ranges.
      selectionBase.setRows(leaves, checkState(id) !== 'checked');
      if (index !== undefined) selectionBase.setAnchor(index);
      return;
    }
    if (selectDescendants() && !shiftKey && setTree(selectionBase.state, id, checkState(id) !== 'checked')) return;
    selectionBase.toggle(id, index, shiftKey);
  };
  const handleRowClick: RowSelectionApi['handleRowClick'] = (id, index, event) => {
    const leaves = !event.shiftKey ? groupLeaves(id) : undefined;
    if (leaves && selectionMode() === 'multiple') {
      const additive = event.metaKey || event.ctrlKey;
      const base: SelectionState = additive ? selectionBase.state : { mode: 'some', selectedIds: [] };
      selectionBase.setState(setRowsSelected(base, leaves, additive ? checkState(id) !== 'checked' : true));
      selectionBase.setAnchor(index);
      return;
    }
    if (leaves) return; // single selection: a group isn't a row to select
    if (selectDescendants() && !event.shiftKey) {
      const additive = event.metaKey || event.ctrlKey;
      const base: SelectionState = additive ? selectionBase.state : { mode: 'some', selectedIds: [] };
      if (setTree(base, id, additive ? checkState(id) !== 'checked' : true)) return;
    }
    selectionBase.handleRowClick(id, index, event);
  };
  const selection: DataGridInstance<TData>['selection'] = {
    get state() {
      return selectionBase.state;
    },
    isSelected: selectionBase.isSelected,
    setRows: selectionBase.setRows,
    selectAllAcrossPages: selectionBase.selectAllAcrossPages,
    clear: selectionBase.clear,
    setState: selectionBase.setState,
    setAnchor: selectionBase.setAnchor,
    toggle: command(toggle),
    handleRowClick: command(handleRowClick),
    checkState,
    get count() {
      const t = treeState();
      const totalRows = t ? t.model.all.length - t.model.fillers.size : leafById().size;
      return t
        ? selectedData(selectionBase.state).length
        : countSelected(selectionBase.state, data().totalCount ?? (data().isServer ? undefined : totalRows));
    },
    selectedRows: () => selectedData(selectionBase.state),
  };

  /* ------------------------------- actions ------------------------------- */

  const getColumnInfo = (id: string) => columnInfo().get(id);

  /* ------------------------------- editing ------------------------------- */

  const getAnyRow = (id: string): GridRow<TData> | undefined =>
    (table.getPrePaginatedRowModel().rowsById[id] ?? table.getCoreRowModel().rowsById[id]) as GridRow<TData> | undefined;
  const leafColumnIds = computed(() => [...columnInfo().values()].filter((c) => !c.isGroup).map((c) => c.id));
  const editing: EditingInternal<TData> = injectCellEditing<TData>(() => ({
    store: overlay,
    getColumnInfo,
    columnIds: leafColumnIds(),
    getRow: getAnyRow,
    getSourceRow: (id) => {
      const t = treeStateRef.current;
      if (t) {
        const node = t.nodeById.get(id);
        return { row: node, gone: node === undefined };
      }
      const server = serverGroupsRef.current;
      if (server) return { row: server.loadedRows().find((r, i) => getRowId(r, i) === id), gone: false };
      if (opts().fetchPage || opts().dataSource) return { row: undefined, gone: false };
      const row = rowsData().find((r, i) => getRowId(r, i) === id);
      return { row, gone: row === undefined };
    },
    isGroupRow,
    isFiller: (original) => !!treeStateRef.current?.model.fillers.has(original),
    isServerNode,
    mode: opts().editMode ?? 'cell',
    onCellEdit: opts().onCellEdit,
    onCellsEdit: opts().onCellsEdit,
    locale: locale(),
    nextSeq,
    configHistory: configApi,
    getRangeContext: () => {
      const rows = table.getRowModel().rows as GridRow<TData>[];
      // Same column positions as copy: range indexes without the system columns.
      const ordered = Object.entries(table.getCellSelectionColumnIndexes()).sort((x, y) => x[1] - y[1]);
      const data = ordered.filter(([id]) => !isSystemColumn(id));
      const columnIds = data.map(([id]) => id);
      let bounds: RangeContext<TData>['bounds'] = null;
      const merged = table.getSelectedCellCount() > 1 ? mergeBounds(table.getCellSelectionBounds()) : null;
      if (merged) {
        const min = data.findIndex(([, i]) => i >= merged.minColumnIndex);
        let max = -1;
        data.forEach(([, i], k) => {
          if (i <= merged.maxColumnIndex) max = k;
        });
        if (min !== -1 && max >= min) bounds = { ...merged, minColumnIndex: min, maxColumnIndex: max };
      }
      const f = table.getFocusedCell();
      const rowIndex = f ? rows.findIndex((r) => r.id === f.row.id) : -1;
      const columnIndex = f ? columnIds.indexOf(f.column.id) : -1;
      return {
        rows,
        columnIds,
        bounds,
        focused: rowIndex >= 0 && columnIndex >= 0 ? { rowIndex, columnIndex } : null,
        firstRowIndex: paginated() && !isServer() ? pageIndex() * page().pageSize : 0,
      };
    },
  }));
  clearEditRedo.current = editing.clearRedo;

  // The public layout API leaves out the config's own timeline: `history` merges it with edits.
  const publicConfigApi: GridConfigApi = {
    get config() {
      return configApi.config;
    },
    get defaultConfig() {
      return configApi.defaultConfig;
    },
    update,
    setConfig: configApi.setConfig,
    reset: configApi.reset,
    get hydrated() {
      return configApi.hydrated;
    },
  };
  const history: GridHistory = {
    undo: editing.undo,
    redo: editing.redo,
    get canUndo() {
      return editing.canUndo;
    },
    get canRedo() {
      return editing.canRedo;
    },
  };

  // Master-detail: forget panels of rows that are gone (client data) or no longer have a detail (`hasDetail` turned false), so a
  // row that comes back starts closed. Not while server data is reloading (a refresh replaces the rows but keeps their ids).
  effect(() => {
    baseData();
    const o = opts();
    const open = expanded();
    if (!o.renderDetail || treeState() || data().isFetching || open === true) return;
    // Angular: read after the table took the new data (its options follow in an effect), so this re-runs then too.
    const byId = table.getCoreRowModel().rowsById;
    // Server data only holds the loaded pages (and nothing after a failed refresh): a missing id isn't a gone row.
    const server = !!(o.fetchPage || o.dataSource);
    const gone = new Set(Object.keys(open).filter((id) => (byId[id] ? !byId[id].getCanExpand() : !server)));
    if (gone.size)
      untracked(() =>
        setExpanded((prev) => (prev === true ? prev : Object.fromEntries(Object.entries(prev).filter(([id]) => !gone.has(id))))),
      );
  });

  // Drop overlay entries once the data has the edited value (or something newer), or the row is gone.
  // Runs after the data changes, never during render.
  effect(() => {
    baseData();
    // Angular: tracks the row models too, which follow the data an effect later.
    table.getPrePaginatedRowModel();
    table.getCoreRowModel();
    untracked(() => {
      if (overlay.isEmpty()) return;
      const stale: [string, string][] = [];
      const rebased: [string, string, OverlayEntry][] = [];
      overlay.forEach((rowId, columnId, entry) => {
        const row = getAnyRow(rowId);
        const read = overlay.readers.get(columnId);
        if (!row || !read) return void stale.push([rowId, columnId]);
        const source = read(row.original, row.index);
        if (valuesEqual(source, entry.base)) return;
        // Still saving: the app wrote an older save's value. The newer edit stays on screen, based on the new source.
        if (entry.status === 'saving' && !valuesEqual(source, entry.value)) rebased.push([rowId, columnId, { ...entry, base: source }]);
        else stale.push([rowId, columnId]);
      });
      for (const [rowId, columnId] of stale) overlay.delete(rowId, columnId);
      for (const [rowId, columnId, entry] of rebased) overlay.set(rowId, columnId, entry);
    });
  });
  const getLabel = (id: string) => {
    const info = columnInfo().get(id);
    return (isRenamable(info) ? config().columnLabels?.[id] : undefined) ?? info?.label ?? id;
  };

  // Angular: React rebuilds the actions when the columns change; here they read the current columns when called.
  const meta = (id: string) => columnInfo().get(id)?.meta ?? {};
  const canMove = (id: string) => meta(id).movable !== false && !meta(id).lockPosition;
  const sortByOrder = (ids: string[], order: string[]) => {
    const pos = new Map(order.map((c, i) => [c, i]));
    return [...ids].sort((a, b) => (pos.get(a) ?? 0) - (pos.get(b) ?? 0));
  };
  const pinSideOf = (id: string): PinSide | false => {
    const index = columnIndex();
    const node = index.get(getRootId(index, id));
    return node ? getPinSide(configRef.current.columnPinning, getLeafIds(node)) : false;
  };
  const pin = (id: string, side: PinSide | false) => {
    const index = columnIndex();
    if (meta(getRootId(index, id)).pinnable === false) return;
    const c = configRef.current;
    const from = pinSideOf(id);
    if (from === side) return;
    const next = pinColumnInTree(tree(), c.columnOrder, c.columnPinning, id, side);
    const root = index.get(getRootId(index, id));
    const ids = root ? getLeafIds(root) : [id];
    update((cfg) => ({ ...cfg, columnPinning: next }), { type: 'pin', columnIds: ids, from, to: side });
    onColumnPinningChange?.(next, { columnIds: ids, side });
  };
  const getAlign = (id: string) => ({
    ...getDefaultAlignment(columnInfo().get(id) ?? systemInfo().get(id)),
    ...configRef.current.alignment[id],
  });

  const actions: GridActions = {
    canMoveColumn: canMove,
    moveColumn: command((activeId: string, overId: string) => {
      const c = configRef.current;
      const index = columnIndex();
      const a = index.get(activeId);
      const o = index.get(overId);
      if (!a || !o || !canMove(activeId)) return false;
      let pinning = c.columnPinning;
      let pinChange: { from: PinSide | false; to: PinSide | false } | null = null;
      // Top-level columns may cross pin zones; their pin state follows the drop target.
      if (a.parentId === null && o.parentId === null) {
        const from = getPinSide(pinning, getLeafIds(a));
        const to = getPinSide(pinning, getLeafIds(o));
        if (from !== to) {
          if (meta(activeId).pinnable === false) return false;
          pinning = pinColumnInTree(tree(), c.columnOrder, pinning, activeId, to);
          pinChange = { from, to };
        }
      }
      const order = moveColumnInTree(tree(), c.columnOrder, activeId, overId, {
        canMove,
        isLocked: (id) => !!meta(id).lockPosition,
      });
      if (!order) return false;
      pinning = { left: sortByOrder(pinning.left, order), right: sortByOrder(pinning.right, order) };
      const from = c.columnOrder.indexOf(getLeafIds(a)[0] ?? activeId);
      const to = order.indexOf(getLeafIds(a)[0] ?? activeId);
      update((cfg) => ({ ...cfg, columnOrder: order, columnPinning: pinning }), {
        type: 'order',
        columnId: activeId,
        from,
        to,
      });
      if (pinChange) {
        onColumnPinningChange?.(pinning, { columnIds: getLeafIds(a), side: pinChange.to });
      }
      onColumnOrderChange?.(order, { columnId: activeId });
      return true;
    }),
    pinColumn: command(pin),
    cyclePin: command((id: string) => {
      const side = pinSideOf(id);
      pin(id, side === false ? 'left' : side === 'left' ? 'right' : false);
    }),
    getPinSide: pinSideOf,
    getAlign,
    setAlign: command((id: string, target: 'cell' | 'header', align: Align) => {
      const prev = getAlign(id);
      const key = target === 'cell' ? 'align' : 'headerAlign';
      if (prev[key] === align) return;
      update(
        (c) => ({ ...c, alignment: { ...c.alignment, [id]: { ...c.alignment[id], [key]: align } } }),
        { type: 'align', columnId: id, target, from: prev[key], to: align },
      );
    }),
    renameColumn: command((id: string, label: string | undefined) => {
      const info = columnInfo().get(id);
      if (!isRenamable(info)) return;
      update((c) => setColumnLabel(c, id, label, info.label), {
        type: 'rename',
        columnId: id,
        from: config().columnLabels?.[id] ?? info.label,
        to: label?.trim() || info.label,
      });
    }),
    setVisibility: command((ids: string[], visible: boolean) => {
      const index = columnIndex();
      const leafIds = ids.flatMap((id) => {
        const node = index.get(id);
        return node ? getLeafIds(node) : [id];
      });
      const hideable = leafIds.filter((id) => visible || meta(id).hideable !== false);
      setVisibilityConfig((prev) => {
        const next = { ...prev };
        for (const id of hideable) next[id] = visible;
        return next;
      });
    }),
    setColumnFilter: command((id: string, value: ColumnFilterValue | undefined) =>
      setFiltersConfig((prev) => {
        const rest = prev.filter((f) => f.id !== id);
        return value === undefined ? rest : [...rest, { id, value }];
      }),
    ),
    clearFilters: command(() => {
      update((c) => ({ ...c, columnFilters: [], globalFilter: '' }), { type: 'filter', columnId: null, value: undefined });
      onFilterChange?.([], '');
    }),
    setGlobalFilter: command((value: string) => setGlobalFilterConfig(value)),
    setSorting: command((sorting: SortingState) => setSortingConfig(sorting)),
    toggleSidebar: command((open?: boolean) => {
      const next = open ?? !configRef.current.sidebarOpen;
      update((c) => ({ ...c, sidebarOpen: next }), { type: 'sidebar', open: next }, { history: false });
    }),
    setDensity: command((density: Density) => update((c) => ({ ...c, density }), { type: 'density', density })),
    setGrouping: command((grouping: string[]) => setGroupingConfig(grouping)),
    setColumnSizes: command((sizes: Record<string, number>) =>
      update((c) => ({ ...c, columnSizing: { ...c.columnSizing, ...sizes } }), {
        type: 'resize',
        columnIds: Object.keys(sizes),
      }),
    ),
    resetColumn: command((id: string) => {
      const node = columnIndex().get(id);
      const ids = node ? [...new Set([id, ...getLeafIds(node)])] : [id];
      update(
        (c) => {
          const sizing = { ...c.columnSizing };
          const visibility = { ...c.columnVisibility };
          const alignment = { ...c.alignment };
          for (const x of ids) {
            delete sizing[x];
            delete visibility[x];
            delete alignment[x];
          }
          return {
            ...ids.reduce((next, x) => setColumnLabel(next, x), c),
            columnSizing: sizing,
            columnVisibility: visibility,
            alignment,
            columnPinning: {
              left: c.columnPinning.left.filter((x) => !ids.includes(x)),
              right: c.columnPinning.right.filter((x) => !ids.includes(x)),
            },
          };
        },
        { type: 'reset', columnId: id },
      );
    }),
    resetColumns: command(() => configApi.reset()),
  };

  /* -------------------------------- views -------------------------------- */

  const views = injectViews(() => {
    const o = opts();
    const store = storage();
    return {
      ...(o.views ? { builtIn: o.views } : {}),
      ...(store ? { storage: store } : {}),
      storageKey: storageKey(),
      config: config(),
      applyConfig: (c) => configApi.setConfig(c, 'view'),
      copySuffix: locale().copySuffix,
      normalize: (c) => sanitizeConfig(c, untracked(defaults)),
    };
  });

  const treeApi = computed(() => {
    const t = treeState();
    return t
      ? {
          ...t,
          expandAll: command(() =>
            setExpanded(
              Object.fromEntries(
                t.allIds
                  .filter((id) => {
                    const node = t.nodeById.get(id);
                    return node !== undefined && (t.model.children.get(node)?.length ?? 0) > 0;
                  })
                  .map((id) => [id, true]),
              ),
            ),
          ),
          collapseAll: command(() => setExpanded({})),
        }
      : null;
  });

  const setPagination = (next: Partial<PaginationState>) => {
    const pageCountNow = untracked(pageCount);
    setPage((s) => {
      const pageSize = Math.max(1, next.pageSize ?? s.pageSize);
      // A new page size starts from the first page, unless a page was asked for too.
      const wanted = next.pageIndex ?? (pageSize !== s.pageSize ? 0 : s.pageIndex);
      const count = pageSize === s.pageSize ? pageCountNow : undefined;
      const pageIndex = Math.max(0, count === undefined ? wanted : Math.min(wanted, count - 1));
      return pageIndex === s.pageIndex && pageSize === s.pageSize ? s : { ...s, pageIndex, pageSize };
    });
  };
  let lastPage = untracked(() => ({ pageIndex: pageIndex(), pageSize: page().pageSize }));
  effect(() => {
    if (!paginated()) return;
    const index = pageIndex();
    const size = page().pageSize;
    if (lastPage.pageIndex === index && lastPage.pageSize === size) return;
    lastPage = { pageIndex: index, pageSize: size };
    untracked(() => opts().onPaginationChange?.({ pageIndex: index, pageSize: size }));
  });
  const pagination = computed((): GridPaginationApi | null => {
    if (!paginated()) return null;
    const index = pageIndex();
    const count = pageCount();
    return {
      pageIndex: index,
      pageSize: page().pageSize,
      pageCount: count,
      rowCount: pageRowCount(),
      canPreviousPage: index > 0,
      canNextPage: count === undefined ? data().hasNextPage : index < count - 1,
      setPagination: command(setPagination),
    };
  });

  return {
    table,
    get rows() {
      return pageRows();
    },
    get pagination() {
      return pagination();
    },
    get tree() {
      return treeApi();
    },
    get allRowIds() {
      return allRowIds();
    },
    isGroupRow,
    get groupingEnabled() {
      return groupingEnabled();
    },
    get grouped() {
      return grouped();
    },
    get serverGroups() {
      return serverGroups();
    },
    get config() {
      return config();
    },
    configApi: publicConfigApi,
    history,
    get columnTree() {
      return orderedTree();
    },
    get columnIndex() {
      return columnIndex();
    },
    getColumnInfo,
    getLabel,
    get data() {
      return data();
    },
    selection,
    actions,
    views,
    get locale() {
      return locale();
    },
    get options() {
      return opts();
    },
    editing,
  };
}
