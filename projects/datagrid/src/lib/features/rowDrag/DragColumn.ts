import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { flexRenderComponent, injectFlexRenderContext, type CellContext, type RowData } from '@tanstack/angular-table';
import type { GridFeatures } from '../../core/features';
import type { GridColumnDef, GridRow } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { DRAG_COLUMN_ID } from '../../core/columns';
import { Icon } from '../../components/Icons';

@Component({
  selector: 'gw-drag-handle',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    @if (ui.rowDrag.canDrag(row())) {
      <!-- Roving: only the focused row's grip is a tab stop (Shift+Tab from its cell). -->
      <button
        type="button"
        data-dg-drag-handle=""
        [attr.aria-label]="ui.grid.locale.rowDragHandle"
        [attr.aria-disabled]="ui.rowDrag.disabled() || null"
        [attr.tabindex]="focusedRow() === row().id ? 0 : -1"
        (mousedown)="ui.rowDrag.onHandleMouseDown(row(), $event)"
        (keydown)="ui.rowDrag.onHandleKeyDown(row(), $event)"
        (click)="$event.stopPropagation()"
        [class]="cls()"
      ><svg gwIcon="grip" class="size-3.5"></svg></button>
    }
  `,
})
export class DragHandle<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  private readonly ctx = injectFlexRenderContext<CellContext<GridFeatures, TData, unknown>>();
  protected readonly row = computed(() => this.ctx.row as GridRow<TData>);
  protected readonly focusedRow = computed(() => this.ui.grid.table.getFocusedCell()?.row.id);
  protected readonly cls = computed(
    () =>
      `dg-drag-handle flex size-6 items-center justify-center rounded text-dg-muted ${this.ui.rowDrag.disabled() ? 'cursor-not-allowed opacity-40' : 'cursor-grab hover:text-dg-text'} ${this.ui.classNames().rowDragHandle ?? ''}`,
  );
}

// Screen readers need a column name; the grip's own label says what the column is for.
@Component({
  selector: 'gw-drag-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<span class="dg-sr">{{ ui.grid.locale.rowDragHandle }}</span>`,
})
export class DragHeader {
  protected readonly ui = injectGridUi();
}

/** The grip column (`rowDrag`), pinned to the start edge. */
export function createDragColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: DRAG_COLUMN_ID,
    size: 32,
    minSize: 32,
    maxSize: 32,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => flexRenderComponent(DragHeader),
    cell: () => flexRenderComponent(DragHandle),
    meta: { label: 'Drag', align: 'center', headerAlign: 'center', exportable: false, movable: false },
  } as GridColumnDef<TData>;
}
