import { inject, InjectionToken } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { GridLocale } from '../features/i18n/locales/en';

/**
 * What the styled grid shares with its parts (React's `GridUiContext`). Internal: `DataGrid` provides it in Phase 4
 * and grows it to React's members; only what ported parts read is declared.
 */
export interface GridUiContextValue<TData extends RowData = RowData> {
  /** The grid instance. Narrowed to the members read so far; `DataGridInstance<TData>` once `injectDataGrid` lands. */
  grid: { locale: GridLocale; readonly __row?: TData };
}

export const GRID_UI = new InjectionToken<GridUiContextValue>('GRID_UI');

/** The enclosing grid's UI context (React's `useGridUi`). */
export function injectGridUi<TData extends RowData = RowData>(): GridUiContextValue<TData> {
  const ctx = inject(GRID_UI, { optional: true });
  if (!ctx) throw new Error('[datagrid] Grid components must be rendered inside <DataGrid>.');
  return ctx as GridUiContextValue<TData>;
}
