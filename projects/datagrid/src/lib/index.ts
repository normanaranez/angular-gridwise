/**
 * @gridwise/angular — an AG Grid-style data grid for Angular.
 *
 * Main entry: the `DataGrid` component, theming, locales, storage adapters and
 * every public type. Import `@gridwise/angular/styles.css` once in your app.
 */
export { DataGrid } from './DataGrid';
export { injectDataGrid } from './core/useDataGrid';
export type { DataGridInstance, GridActions, DataState, InjectDataGridOptions } from './core/useDataGrid';
export type * from './publicTypes';

export { DataGridThemeProvider, provideDataGridTheme } from './theme/ThemeProvider';
export type { ThemeContextValue } from './theme/ThemeProvider';
export { DataGridEmptyState, DataGridLoadingState, DataGridErrorState, DataGridToolbar, DataGridDetail } from './components/templates';
export type { DataGridErrorStateContext, DataGridToolbarContext, DataGridDetailContext } from './components/templates';
export { themes, defaultTheme, materialTheme, antdTheme, bootstrapTheme, chakraTheme, shadcnTheme } from './theme/presets';
export type { ThemeName } from './theme/presets';
export { defaultDensity } from './theme/tokens';
export type { GridTokens, DensityTokens, ThemeOverrides } from './theme/tokens';

export { en } from './features/i18n/locales/en';
export { mergeLocale } from './features/i18n/LocaleProvider';

export {
  localStorageAdapter,
  sessionStorageAdapter,
  noopStorageAdapter,
  memoryStorageAdapter,
} from './features/persistence/storageAdapters';
export { CONFIG_VERSION, configsEqual } from './features/persistence/config';

export { defaultHotkeys } from './features/hotkeys/useGridHotkeys';
export { aggregations } from './features/grouping/aggregations';
export type {
  TextFilterValue,
  NumberFilterValue,
  DateFilterValue,
  SetFilterValue,
  ColumnFilterValue,
} from './features/filter/filterFns';
export { matchFilter } from './features/filter/filterFns';
export { TREE_COLUMN_ID } from './features/tree/treeData';

export type * from './types';
