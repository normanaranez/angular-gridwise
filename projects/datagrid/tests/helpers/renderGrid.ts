/**
 * React Testing Library's `render(<DataGrid {...props} />)` shape for `<gw-data-grid>`, so twins of React's component
 * tests keep React's props and callback assertions.
 *
 * - Every prop is set with `setInput` under React's name (`'aria-label'`, `views`, function inputs such as `onCellEdit`).
 * - Each `on*` notification callback is wired to its output and called with React's arguments
 *   (`filterChange {filters, globalFilter}` calls `onFilterChange(filters, globalFilter)`).
 * - `rerender(next)` replaces the props like a React re-render: props left out go back to `undefined`.
 * - `tplOf('<span>x</span>')` builds a template for template props (`emptyState`, `loadingState`); the markup sits in a
 *   `display: contents` span.
 */
import { Component, createComponent, EnvironmentInjector, type TemplateRef, viewChild, type OutputRef } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import type { RowData } from '@tanstack/angular-table';
import { DataGrid } from '../../src/lib/DataGrid';
import type { DataGridProps } from '../../src/lib/types';

export { waitFor } from '@testing-library/dom';

export type GridProps<TData extends RowData> = DataGridProps<TData>;

type Callback = (...args: never[]) => unknown;

/** React callback → output name and the arguments React passes. */
const OUTPUTS: Record<string, [output: string, args: (e: never) => unknown[]]> = {
  onPaginationChange: ['paginationChange', (e) => [e]],
  onRowDrop: ['rowDrop', (e) => [e]],
  onConfigChange: ['configChangeDetail', (e: { config: unknown; change: unknown }) => [e.config, e.change]],
  onRowClick: ['rowClick', (e: { row: unknown; event: unknown }) => [e.row, e.event]],
  onRowDoubleClick: ['rowDoubleClick', (e: { row: unknown; event: unknown }) => [e.row, e.event]],
  onCellClick: ['cellClick', (e) => [e]],
  onSortChange: ['sortChange', (e) => [e]],
  onFilterChange: ['filterChange', (e: { filters: unknown; globalFilter: unknown }) => [e.filters, e.globalFilter]],
  onColumnOrderChange: ['columnOrderChange', (e: { columnOrder: unknown; columnId: string }) => [e.columnOrder, { columnId: e.columnId }]],
  onColumnSizingChange: ['columnSizingChange', (e) => [e]],
  onColumnPinningChange: [
    'columnPinningChange',
    (e: { columnPinning: unknown; columnIds: unknown; side: unknown }) => [e.columnPinning, { columnIds: e.columnIds, side: e.side }],
  ],
  onColumnVisibilityChange: ['columnVisibilityChange', (e) => [e]],
  onSelectionChange: ['selectionChange', (e: { selection: unknown; selectedRows: unknown }) => [e.selection, e.selectedRows]],
  onScrollEnd: ['scrollEnd', () => []],
  onExport: ['export', (e) => [e]],
  onRenderError: ['renderError', (e: { error: unknown; info: unknown }) => [e.error, e.info]],
  onDetailExpandedChange: ['detailExpandedChange', (e: { row: unknown; expanded: unknown }) => [e.row, e.expanded]],
};

export interface RenderGridResult<TData extends RowData> {
  fixture: ComponentFixture<DataGrid<TData>>;
  rerender: (props: GridProps<TData>) => Promise<void>;
  container: HTMLElement;
  unmount: () => void;
}

export async function renderGrid<TData extends RowData>(
  props: GridProps<TData>,
  options: { ref?: { current: DataGrid<TData> | null } } = {},
): Promise<RenderGridResult<TData>> {
  const fixture = TestBed.createComponent(DataGrid<TData>);
  let current: Record<string, unknown> = {};
  const grid = fixture.componentInstance as unknown as Record<string, OutputRef<never>>;
  for (const [name, [output, args]] of Object.entries(OUTPUTS)) {
    grid[output]!.subscribe((e: never) => {
      const cb = current[name] as Callback | undefined;
      (cb as ((...a: unknown[]) => unknown) | undefined)?.(...args(e));
    });
  }
  let set = new Set<string>();
  const apply = (next: GridProps<TData>) => {
    current = next as unknown as Record<string, unknown>;
    const keys = new Set(Object.keys(current).filter((k) => !(k in OUTPUTS)));
    for (const k of set) if (!keys.has(k)) fixture.componentRef.setInput(k, undefined);
    for (const k of keys) fixture.componentRef.setInput(k, current[k]);
    set = keys;
  };
  apply(props);
  if (options.ref) options.ref.current = fixture.componentInstance;
  fixture.detectChanges();
  await fixture.whenStable();
  return {
    fixture,
    container: fixture.nativeElement as HTMLElement,
    rerender: async (next) => {
      apply(next);
      fixture.detectChanges();
      await fixture.whenStable();
    },
    unmount: () => fixture.destroy(),
  };
}

// A `display: contents` span adds no box, so the markup lays out as if it were the template's own.
@Component({
  template: `<ng-template #t><span style="display: contents" [innerHTML]="html"></span></ng-template>`,
})
class TemplateHost {
  html = '';
  readonly t = viewChild.required<TemplateRef<unknown>>('t');
}

/** A template rendering `html`, for template props (React's element props such as `emptyState={<span>x</span>}`). */
export function tplOf<C = unknown>(html: string): TemplateRef<C> {
  // Not TestBed.createComponent: that removes the other fixtures' root elements from the document.
  const ref = createComponent(TemplateHost, { environmentInjector: TestBed.inject(EnvironmentInjector) });
  ref.instance.html = html;
  ref.changeDetectorRef.detectChanges();
  return ref.instance.t() as TemplateRef<C>;
}
