import { inject, InjectionToken, type Signal, type WritableSignal } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { AngularVirtualizer } from '@tanstack/angular-virtual';
import type { DataGridInstance } from '../core/useDataGrid';
import type { ClassNameSlot, ContextMenuItem, ContextMenuParams, DataGridProps, ExportOptions } from '../types';
import type { ColumnLayout } from './layout';
import type { RowDragUi } from '../features/rowDrag/useRowDrag';
import type { FillUi } from '../features/fill/useFillHandle';
import type { CellMenuTarget } from '../features/menu/CellMenu';

/**
 * What the styled grid shares with its parts (React's `GridUiContext`). Internal: `DataGrid` provides it.
 *
 * Angular: React's per-render values are signals, its element refs are element signals, and `props` is a signal of
 * every input as React's props object.
 */
export interface GridUiContextValue<TData extends RowData = RowData> {
  grid: DataGridInstance<TData>;
  /** All of `<DataGrid>`'s inputs, including the UI-only ones `injectDataGrid` doesn't take. */
  props: Signal<DataGridProps<TData>>;
  rootEl: Signal<HTMLDivElement | undefined>;
  scrollEl: Signal<HTMLDivElement | undefined>;
  searchEl: WritableSignal<HTMLInputElement | undefined>;
  portal: Signal<HTMLElement | undefined>;
  layout: Signal<ColumnLayout<TData>>;
  rowVirtualizer: AngularVirtualizer<HTMLDivElement, HTMLDivElement>;
  columnVirtualizer: AngularVirtualizer<HTMLDivElement, HTMLDivElement>;
  dynamicRowHeight: Signal<boolean>;
  headerRowCount: Signal<number>;
  classNames: Signal<Partial<Record<ClassNameSlot, string>>>;
  rowHeight: Signal<number>;
  headerHeight: Signal<number>;
  isRtl: Signal<boolean>;
  floatingFilters: Signal<boolean>;
  /** Opens a header's filter popover. */
  filterOpenFor: WritableSignal<string | null>;
  autosize: (columnIds?: string[]) => void;
  /** Sizes the visible columns to fill the grid's width (an undo step). */
  sizeColumnsToFit: () => void;
  /** Focuses a grid cell (e.g. after an editor closes). */
  focusCell: (rowId: string, columnId: string) => void;
  /** Row editing: moves to the row's next or previous editor without saving. */
  moveRowEditor: (rowId: string, columnId: string, move: 'next' | 'previous') => void;
  exportData: (options: ExportOptions) => Promise<void>;
  /** Copies the selected cell range (or selected rows, or the focused cell), with or without a header line. */
  copyRange: (withHeaders: boolean) => Promise<string>;
  exportProgress: Signal<{ loaded: number; total?: number } | null>;
  cancelExport: () => void;
  exportMenuOpen: WritableSignal<boolean>;
  openShortcuts: () => void;
  formatHotkey: (action: string) => string | undefined;
  getFilterOptions?: DataGridProps<TData>['getFilterOptions'];
  getContextMenuItems?: (params: ContextMenuParams<TData>) => ContextMenuItem[];
  onRenderError?: (error: unknown, info: { rowId: string; columnId: string }) => void;
  rowDrag: RowDragUi<TData>;
  fill: FillUi;
  /** Opens the cell menu (`cellContextMenu`). */
  openCellMenu: (target: CellMenuTarget) => void;
}

export const GRID_UI = new InjectionToken<GridUiContextValue>('GRID_UI');

/** The enclosing grid's UI context (React's `useGridUi`). */
export function injectGridUi<TData extends RowData = RowData>(): GridUiContextValue<TData> {
  const ctx = inject(GRID_UI, { optional: true });
  if (!ctx) throw new Error('[datagrid] Grid components must be rendered inside <DataGrid>.');
  return ctx as unknown as GridUiContextValue<TData>;
}
