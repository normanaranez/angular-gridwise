import { Type } from '@angular/core';

export interface ExampleEntry {
  /** The example component, loaded on demand. */
  load: () => Promise<Type<unknown>>;
  /** Its source file as text, for the Code tab. */
  source: () => Promise<string>;
}

/** `BasicGrid` → `basic-grid.ts`: the Angular file of a React example name. */
export const fileOf = (name: string): string => `${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}.ts`;

// The application builder's `loader: 'text'` import attribute bundles the file's source; TypeScript still types the
// import as the module, so it is read as `{ default: string }`.
const text = (m: Promise<unknown>): Promise<string> => m.then((x) => (x as { default: string }).default);

/** Live examples by React's example name, as used in pages: `<gw-example name="BasicGrid"></gw-example>`. */
export const EXAMPLES: Record<string, ExampleEntry> = {
  BasicGrid: {
    load: () => import('./basic-grid').then((m) => m.BasicGrid),
    source: () => text(import('./basic-grid', { with: { loader: 'text' } })),
  },
  GridSize: {
    load: () => import('./grid-size').then((m) => m.GridSize),
    source: () => text(import('./grid-size', { with: { loader: 'text' } })),
  },
  MultiSort: {
    load: () => import('./multi-sort').then((m) => m.MultiSort),
    source: () => text(import('./multi-sort', { with: { loader: 'text' } })),
  },
  Filtering: {
    load: () => import('./filtering').then((m) => m.Filtering),
    source: () => text(import('./filtering', { with: { loader: 'text' } })),
  },
  ServerFilters: {
    load: () => import('./server-filters').then((m) => m.ServerFilters),
    source: () => text(import('./server-filters', { with: { loader: 'text' } })),
  },
  RowSelection: {
    load: () => import('./row-selection').then((m) => m.RowSelection),
    source: () => text(import('./row-selection', { with: { loader: 'text' } })),
  },
  SelectAcrossPages: {
    load: () => import('./select-across-pages').then((m) => m.SelectAcrossPages),
    source: () => text(import('./select-across-pages', { with: { loader: 'text' } })),
  },
  Virtualization: {
    load: () => import('./virtualization').then((m) => m.Virtualization),
    source: () => text(import('./virtualization', { with: { loader: 'text' } })),
  },
  InfiniteScroll: {
    load: () => import('./infinite-scroll').then((m) => m.InfiniteScroll),
    source: () => text(import('./infinite-scroll', { with: { loader: 'text' } })),
  },
  InfiniteReactQuery: {
    load: () => import('./infinite-react-query').then((m) => m.InfiniteReactQuery),
    source: () => text(import('./infinite-react-query', { with: { loader: 'text' } })),
  },
  Pagination: {
    load: () => import('./pagination').then((m) => m.Pagination),
    source: () => text(import('./pagination', { with: { loader: 'text' } })),
  },
  ServerPagination: {
    load: () => import('./server-pagination').then((m) => m.ServerPagination),
    source: () => text(import('./server-pagination', { with: { loader: 'text' } })),
  },
  TreeData: {
    load: () => import('./tree-data').then((m) => m.TreeData),
    source: () => text(import('./tree-data', { with: { loader: 'text' } })),
  },
  TreeDataOrgChart: {
    load: () => import('./tree-data-org-chart').then((m) => m.TreeDataOrgChart),
    source: () => text(import('./tree-data-org-chart', { with: { loader: 'text' } })),
  },
  GroupedColumns: {
    load: () => import('./grouped-columns').then((m) => m.GroupedColumns),
    source: () => text(import('./grouped-columns', { with: { loader: 'text' } })),
  },
  CellRange: {
    load: () => import('./cell-range').then((m) => m.CellRange),
    source: () => text(import('./cell-range', { with: { loader: 'text' } })),
  },
  Export: {
    load: () => import('./export').then((m) => m.Export),
    source: () => text(import('./export', { with: { loader: 'text' } })),
  },
  ExportAll: {
    load: () => import('./export-all').then((m) => m.ExportAll),
    source: () => text(import('./export-all', { with: { loader: 'text' } })),
  },
  HeaderMenu: {
    load: () => import('./header-menu').then((m) => m.HeaderMenu),
    source: () => text(import('./header-menu', { with: { loader: 'text' } })),
  },
  CellMenu: {
    load: () => import('./cell-menu').then((m) => m.CellMenu),
    source: () => text(import('./cell-menu', { with: { loader: 'text' } })),
  },
  DragAndDrop: {
    load: () => import('./drag-and-drop').then((m) => m.DragAndDrop),
    source: () => text(import('./drag-and-drop', { with: { loader: 'text' } })),
  },
  Resizing: {
    load: () => import('./resizing').then((m) => m.Resizing),
    source: () => text(import('./resizing', { with: { loader: 'text' } })),
  },
  FitColumns: {
    load: () => import('./fit-columns').then((m) => m.FitColumns),
    source: () => text(import('./fit-columns', { with: { loader: 'text' } })),
  },
  Pinning: {
    load: () => import('./pinning').then((m) => m.Pinning),
    source: () => text(import('./pinning', { with: { loader: 'text' } })),
  },
  PinnedRows: {
    load: () => import('./pinned-rows').then((m) => m.PinnedRows),
    source: () => text(import('./pinned-rows', { with: { loader: 'text' } })),
  },
  RowDrag: {
    load: () => import('./row-drag').then((m) => m.RowDrag),
    source: () => text(import('./row-drag', { with: { loader: 'text' } })),
  },
  TreeRowDrag: {
    load: () => import('./tree-row-drag').then((m) => m.TreeRowDrag),
    source: () => text(import('./tree-row-drag', { with: { loader: 'text' } })),
  },
  Alignment: {
    load: () => import('./alignment').then((m) => m.Alignment),
    source: () => text(import('./alignment', { with: { loader: 'text' } })),
  },
  ColumnRenaming: {
    load: () => import('./column-renaming').then((m) => m.ColumnRenaming),
    source: () => text(import('./column-renaming', { with: { loader: 'text' } })),
  },
  ColumnColors: {
    load: () => import('./column-colors').then((m) => m.ColumnColors),
    source: () => text(import('./column-colors', { with: { loader: 'text' } })),
  },
  Sidebar: {
    load: () => import('./sidebar').then((m) => m.Sidebar),
    source: () => text(import('./sidebar', { with: { loader: 'text' } })),
  },
  ToolbarControls: {
    load: () => import('./toolbar-controls').then((m) => m.ToolbarControls),
    source: () => text(import('./toolbar-controls', { with: { loader: 'text' } })),
  },
  ExternalControls: {
    load: () => import('./external-controls').then((m) => m.ExternalControls),
    source: () => text(import('./external-controls', { with: { loader: 'text' } })),
  },
  Persistence: {
    load: () => import('./persistence').then((m) => m.Persistence),
    source: () => text(import('./persistence', { with: { loader: 'text' } })),
  },
  SavedViews: {
    load: () => import('./saved-views').then((m) => m.SavedViews),
    source: () => text(import('./saved-views', { with: { loader: 'text' } })),
  },
  ErrorHandling: {
    load: () => import('./error-handling').then((m) => m.ErrorHandling),
    source: () => text(import('./error-handling', { with: { loader: 'text' } })),
  },
  EmptyLoading: {
    load: () => import('./empty-loading').then((m) => m.EmptyLoading),
    source: () => text(import('./empty-loading', { with: { loader: 'text' } })),
  },
  ApiStorage: {
    load: () => import('./api-storage').then((m) => m.ApiStorage),
    source: () => text(import('./api-storage', { with: { loader: 'text' } })),
  },
  ControlledConfig: {
    load: () => import('./controlled-config').then((m) => m.ControlledConfig),
    source: () => text(import('./controlled-config', { with: { loader: 'text' } })),
  },
  CellEditing: {
    load: () => import('./cell-editing').then((m) => m.CellEditing),
    source: () => text(import('./cell-editing', { with: { loader: 'text' } })),
  },
  SpreadsheetEditing: {
    load: () => import('./spreadsheet-editing').then((m) => m.SpreadsheetEditing),
    source: () => text(import('./spreadsheet-editing', { with: { loader: 'text' } })),
  },
  RowEditing: {
    load: () => import('./row-editing').then((m) => m.RowEditing),
    source: () => text(import('./row-editing', { with: { loader: 'text' } })),
  },
  CustomEditor: {
    load: () => import('./custom-editor').then((m) => m.CustomEditor),
    source: () => text(import('./custom-editor', { with: { loader: 'text' } })),
  },
  FillHandle: {
    load: () => import('./fill-handle').then((m) => m.FillHandle),
    source: () => text(import('./fill-handle', { with: { loader: 'text' } })),
  },
  MasterDetail: {
    load: () => import('./master-detail').then((m) => m.MasterDetail),
    source: () => text(import('./master-detail', { with: { loader: 'text' } })),
  },
  MasterDetailSingle: {
    load: () => import('./master-detail-single').then((m) => m.MasterDetailSingle),
    source: () => text(import('./master-detail-single', { with: { loader: 'text' } })),
  },
  MasterDetailForm: {
    load: () => import('./master-detail-form').then((m) => m.MasterDetailForm),
    source: () => text(import('./master-detail-form', { with: { loader: 'text' } })),
  },
  RowGroupingGrid: {
    load: () => import('./row-grouping-grid').then((m) => m.RowGroupingGrid),
    source: () => text(import('./row-grouping-grid', { with: { loader: 'text' } })),
  },
  GroupPanelSizes: {
    load: () => import('./group-panel-sizes').then((m) => m.GroupPanelSizes),
    source: () => text(import('./group-panel-sizes', { with: { loader: 'text' } })),
  },
  ServerGroupingGrid: {
    load: () => import('./server-grouping-grid').then((m) => m.ServerGroupingGrid),
    source: () => text(import('./server-grouping-grid', { with: { loader: 'text' } })),
  },
  Headless: {
    load: () => import('./headless').then((m) => m.Headless),
    source: () => text(import('./headless', { with: { loader: 'text' } })),
  },
  Hotkeys: {
    load: () => import('./hotkeys').then((m) => m.Hotkeys),
    source: () => text(import('./hotkeys', { with: { loader: 'text' } })),
  },
  PerfBench: {
    load: () => import('./perf-bench').then((m) => m.PerfBench),
    source: () => text(import('./perf-bench', { with: { loader: 'text' } })),
  },
  UrlState: {
    load: () => import('./url-state').then((m) => m.UrlState),
    source: () => text(import('./url-state', { with: { loader: 'text' } })),
  },
  I18nRtl: {
    load: () => import('./i18n-rtl').then((m) => m.I18nRtl),
    source: () => text(import('./i18n-rtl', { with: { loader: 'text' } })),
  },
  Theming: {
    load: () => import('./theming').then((m) => m.Theming),
    source: () => text(import('./theming', { with: { loader: 'text' } })),
  },
  CustomTheme: {
    load: () => import('./custom-theme').then((m) => m.CustomTheme),
    source: () => text(import('./custom-theme', { with: { loader: 'text' } })),
  },
  QuickStart: {
    load: () => import('./quick-start').then((m) => m.QuickStart),
    source: () => text(import('./quick-start', { with: { loader: 'text' } })),
  },
  KitchenSink: {
    load: () => import('./kitchen-sink').then((m) => m.KitchenSink),
    source: () => text(import('./kitchen-sink', { with: { loader: 'text' } })),
  },
  KitchenSinkServer: {
    load: () => import('./kitchen-sink-server').then((m) => m.KitchenSinkServer),
    source: () => text(import('./kitchen-sink-server', { with: { loader: 'text' } })),
  },
  TourCustom: {
    load: () => import('./tour-custom').then((m) => m.TourCustom),
    source: () => text(import('./tour-custom', { with: { loader: 'text' } })),
  },
  TourTree: {
    load: () => import('./tour-tree').then((m) => m.TourTree),
    source: () => text(import('./tour-tree', { with: { loader: 'text' } })),
  },
  Playground: {
    load: () => import('./playground').then((m) => m.Playground),
    source: () => text(import('./playground', { with: { loader: 'text' } })),
  },
};
