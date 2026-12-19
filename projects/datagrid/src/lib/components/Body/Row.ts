import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { RowData } from '@tanstack/angular-table';
import type { GridColumn, GridRow } from '../../types';
import { injectGridUi } from '../GridContext';
import { Cell } from './Cell';
import { DetailRow } from '../../features/detail/DetailRow';
import { cellBgColor } from '../../core/format';
import type { EditingInternal } from '../../features/editing/useCellEditing';

/** Rows before the current page, so `aria-rowindex` is a row's place in the whole list. */
function pageOffset(grid: { pagination: { pageIndex: number; pageSize: number } | null }): number {
  return grid.pagination ? grid.pagination.pageIndex * grid.pagination.pageSize : 0;
}

/**
 * A data row. Angular: React's `children` (group rows replace the cells) is `[cells]="false"` plus projected
 * content; React's `detail` node is `[detail]="true"`, which renders the panel. Editing state goes to each cell as React's `RegionCells` does.
 */
@Component({
  selector: '[gw-row]',
  imports: [Cell, DetailRow, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'row',
    '[attr.aria-rowindex]': 'ariaRowIndex()',
    '[attr.aria-level]': 'ui.grid.tree || ui.grid.grouped ? row().depth + 1 : null',
    '[attr.aria-selected]': "selectable() ? selected() : null",
    // Rows may only be aria-expanded in a treegrid; master-detail puts it on the expand button.
    '[attr.aria-expanded]': '(ui.grid.tree || ui.grid.grouped) && row().getCanExpand() ? row().getIsExpanded() : null',
    '[attr.aria-busy]': 'edit.isRowSaving(row().id) || null',
    '[attr.data-index]': 'index()',
    '[attr.data-row-id]': 'row().id',
    '[attr.data-dragging]': 'ui.rowDrag.state()?.rowId === row().id || null',
    '[attr.data-drop]': 'ui.rowDrag.state()?.target?.rowId === row().id ? ui.rowDrag.state()?.target?.position : null',
    '(click)': 'onClick($event)',
    '(dblclick)': 'onDoubleClick($event)',
    '[class]': "'dg-row absolute start-0 top-0 flex flex-col ' + (ui.classNames().row ?? '')",
    // The editing row stays above its neighbours, so an error message under a cell isn't covered.
    '[style.z-index]': 'edit.active?.rowId === row().id ? 30 : null',
    '[style.transform]': "'translateY(' + start() + 'px)'",
    '[style.width.px]': 'ui.layout().totalWidth',
    '[style.height.px]': 'ui.dynamicRowHeight() || detail() ? null : ui.rowHeight()',
  },
  template: `
    <ng-template #region let-columns>
      @for (column of columns; track column.id) {
        @if (row().getAllCellsByColumnId()[column.id]; as cell) {
          <div
            gw-cell
            [cell]="cell"
            [align]="ui.grid.actions.getAlign(column.id).align"
            [ariaColIndex]="ui.layout().ariaColIndex.get(column.id)"
            [selected]="cell.getIsSelected()"
            [focused]="cell.getIsFocused()"
            [edges]="cell.getIsSelected() ? cell.getSelectionEdges() : null"
            [rowHeight]="ui.dynamicRowHeight() ? ui.rowHeight() : undefined"
            [width]="column.getSize()"
            [bg]="bgOf(column)"
            [editable]="editsOn() ? edit.isEditable(row(), column.id) : undefined"
            [editing]="editsOn() ? edit.hasDraft(row().id, column.id) : undefined"
            [editorActive]="editsOn() ? edit.active?.rowId === row().id && edit.active?.columnId === column.id : undefined"
            [editStatus]="editsOn() ? edit.getStatus(row().id, column.id) : undefined"
            [editError]="editsOn() ? edit.getError(row().id, column.id) : undefined"
            [fillCorner]="ui.fill.corner()?.rowId === row().id && ui.fill.corner()?.columnId === column.id"
            [fillPreview]="ui.fill.dragging() && ui.fill.isPreview(row().id, column.id)"
          ></div>
        }
      }
    </ng-template>
    <div class="flex" [style.min-height.px]="ui.rowHeight()" [style.height.px]="ui.dynamicRowHeight() ? null : ui.rowHeight()">
      @if (cells()) {
        @if (ui.layout().start.length) {
          <div class="dg-pinned-start sticky start-0 z-10 flex bg-dg-bg" [style.width.px]="ui.layout().startWidth">
            <ng-container [ngTemplateOutlet]="region" [ngTemplateOutletContext]="{ $implicit: ui.layout().start }" />
          </div>
        }
        <div class="flex bg-dg-bg" [style.width.px]="ui.layout().centerWidth">
          <div aria-hidden="true" class="shrink-0" [style.width.px]="ui.layout().centerOffset"></div>
          <ng-container [ngTemplateOutlet]="region" [ngTemplateOutletContext]="{ $implicit: ui.layout().visibleCenter }" />
        </div>
        @if (ui.layout().end.length) {
          <div class="dg-pinned-end sticky end-0 z-10 flex bg-dg-bg" [style.width.px]="ui.layout().endWidth">
            <ng-container [ngTemplateOutlet]="region" [ngTemplateOutletContext]="{ $implicit: ui.layout().end }" />
          </div>
        }
      } @else {
        <ng-content />
      }
    </div>
    @if (detail()) {
      <div gw-detail-row [row]="row()" [index]="index()"></div>
    }
  `,
})
export class Row<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  protected get edit(): EditingInternal<TData> {
    return this.ui.grid.editing as EditingInternal<TData>;
  }
  protected readonly editsOn = computed(() => this.edit.hasEditableColumns);
  readonly row = input.required<GridRow<TData>>();
  readonly index = input.required<number>();
  readonly start = input.required<number>();
  readonly selected = input.required<boolean>();
  /** `false` replaces the cells with the projected content (group rows). */
  readonly cells = input(true);
  /** Renders the detail panel under the cells (master-detail). */
  readonly detail = input(false);

  protected readonly selectable = computed(() => {
    const mode = this.ui.props().selectionMode;
    return !!mode && mode !== 'none';
  });
  protected readonly ariaRowIndex = computed(
    () => this.ui.headerRowCount() + (this.ui.props().pinnedTopRows?.length ?? 0) + pageOffset(this.ui.grid) + this.index() + 1,
  );

  constructor() {
    const el = inject<ElementRef<HTMLDivElement>>(ElementRef).nativeElement;
    // React's `ref={rowVirtualizer.measureElement}` on dynamic-height rows.
    afterRenderEffect(() => {
      if (this.ui.dynamicRowHeight() || this.detail()) {
        this.start();
        this.ui.rowVirtualizer.measureElement(el);
      }
    });
  }

  protected bgOf(column: GridColumn<TData>): string | undefined {
    const row = this.row();
    return cellBgColor(row.getValue(column.id), row.original, column.columnDef.meta);
  }

  protected onClick(e: MouseEvent): void {
    const options = this.ui.props();
    if (this.selectable() && !options.checkboxSelection) {
      this.ui.grid.selection.handleRowClick(this.row().id, this.index(), e);
    }
    options.onRowClick?.(this.row(), e);
  }

  protected onDoubleClick(e: MouseEvent): void {
    this.ui.props().onRowDoubleClick?.(this.row(), e);
  }
}

/** A placeholder row for a page that is still loading. */
@Component({
  selector: '[gw-skeleton-row]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'row',
    '[attr.aria-rowindex]': 'ui.headerRowCount() + (ui.props().pinnedTopRows?.length ?? 0) + offset() + index() + 1',
    'aria-busy': 'true',
    class: 'absolute start-0 top-0 flex items-center border-b border-dg-border',
    '[style.transform]': "'translateY(' + start() + 'px)'",
    '[style.width.px]': 'ui.layout().totalWidth',
    '[style.height.px]': 'ui.rowHeight()',
  },
  template: `
    @for (c of ui.layout().displayColumns.slice(0, 12); track c.id) {
      <div class="dg-cell shrink-0" [style.width.px]="c.getSize()"><div class="dg-skeleton h-3 w-3/4 rounded"></div></div>
    }
  `,
})
export class SkeletonRow {
  protected readonly ui = injectGridUi();
  readonly start = input.required<number>();
  readonly index = input.required<number>();
  protected readonly offset = computed(() => pageOffset(this.ui.grid));
}
