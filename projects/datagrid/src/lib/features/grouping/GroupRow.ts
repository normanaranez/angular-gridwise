import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { GridColumn, GridRow } from '../../types';
import { toggleGroupRow } from './toggleGroup';
import { injectGridUi } from '../../components/GridContext';
import { Icon } from '../../components/Icons';
import { formatValue } from '../../core/format';
import { getAggregatedValue, leafRowsOf } from './useRowGrouping';
import { Checkbox } from '../selection/SelectionColumn';
import { SELECT_COLUMN_ID, isBlankGroupValue } from '../../core/columns';
import { isServerNode } from './serverGroups';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;

/**
 * One pin region of a group header row (React's `GroupCells` plus the region `<div>` around it): expand toggle, group
 * value, row count and aggregations. Angular: `GroupRow` is `<div gw-row [cells]="false">` with one of these per
 * region (see `VirtualBody`); the region element is this component's host, so the stylesheet's
 * `.dg-row > div > div > .dg-cell` selectors match as in React. `offset` adds the center region's leading spacer.
 */
@Component({
  selector: '[gw-group-cells]',
  imports: [Icon, Checkbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (offset() !== undefined) {
      <div aria-hidden="true" class="shrink-0 bg-dg-header" [style.width.px]="offset()"></div>
    }
    @for (column of columns(); track column.id) {
      <div
        role="gridcell"
        [attr.data-col-id]="column.id"
        [attr.data-focused]="focusedColumn() === column.id || null"
        [attr.tabindex]="focusedColumn() === column.id ? 0 : -1"
        (mousedown)="onMouseDown($event, column)"
        (contextmenu)="onContextMenu($event, column)"
        [class]="'dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border bg-dg-header ' + justifyOf(column)"
        [style.width.px]="column.getSize()"
        [style.height.px]="ui.rowHeight()"
      >
        @if (column.id === first()) {
          <span class="flex min-w-0 items-center gap-1" [style.padding-inline-start.px]="row().depth * 16">
            <button
              type="button"
              [attr.aria-label]="row().getIsExpanded() ? ui.grid.locale.collapseRow : ui.grid.locale.expandRow"
              [attr.aria-expanded]="row().getIsExpanded()"
              (click)="$event.stopPropagation(); toggle()"
              class="rounded p-0.5 hover:bg-dg-hover"
            >
              <svg [gwIcon]="row().getIsExpanded() ? 'chevronDown' : 'chevronRight'"></svg>
            </button>
            <span class="truncate font-semibold">{{ label() }}</span>
            <span class="text-dg-muted">{{ ui.grid.locale.groupRowCount(count()) }}</span>
          </span>
        } @else if (column.id === selectColumnId && ui.grid.options.selectionMode === 'multiple') {
          <input
            type="checkbox"
            gw-checkbox
            [disabled]="checkboxDisabled()"
            [checked]="checkState() === 'checked'"
            [indeterminate]="checkState() === 'mixed'"
            [label]="checkboxLabel()"
            (toggled)="onToggle($event)"
          />
        } @else {<ng-container>{{ aggregateOf(column) }}</ng-container>}
      </div>
    }
  `,
})
export class GroupCells<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly row = input.required<GridRow<TData>>();
  readonly columns = input.required<GridColumn<TData>[]>();
  readonly first = input.required<string | undefined>();
  /** Width of the center region's leading spacer (column virtualization). */
  readonly offset = input<number>();

  protected readonly selectColumnId = SELECT_COLUMN_ID;
  private readonly leaves = computed(() => leafRowsOf(this.row()));
  // Server grouping: the row is a group node from fetchGroups.
  private readonly node = computed(() => {
    const original = this.row().original;
    return isServerNode(original) && original.__dgServer === 'group' ? original : null;
  });
  private readonly groupColumnId = computed(() => this.node()?.columnId ?? this.row().groupingColumnId);
  private readonly groupValue = computed(() => {
    const node = this.node();
    return node ? ('value' in node.group ? node.group.value : node.group.key) : this.row().groupingValue;
  });
  protected readonly count = computed(() => this.node()?.group.count ?? this.leaves().length);
  protected readonly focusedColumn = computed(() => {
    const focused = this.ui.grid.table.getFocusedCell();
    return focused?.row.id === this.row().id ? focused.column.id : undefined;
  });
  protected readonly label = computed(() => {
    const { grid } = this.ui;
    const id = this.groupColumnId();
    const value = this.groupValue();
    const prefix = id ? `${grid.getLabel(id)}: ` : '';
    const text = isBlankGroupValue(value)
      ? grid.locale.groupBlank
      : formatValue(value, this.node() ? undefined : this.row().original, id ? grid.getColumnInfo(id)?.meta : undefined, grid.locale.code);
    return prefix + text;
  });
  protected readonly checkState = computed(() => this.ui.grid.selection.checkState(this.row().id));
  protected readonly checkboxDisabled = computed(() => {
    const node = this.node();
    return !!node && !this.ui.grid.serverGroups?.loadedRows(node.path).length;
  });
  protected readonly checkboxLabel = computed(() => `${this.ui.grid.locale.selectRow} ${String(this.groupValue() ?? '')}`.trim());

  protected justifyOf(column: GridColumn<TData>): string {
    return justify[column.id === this.first() ? 'left' : column.id === SELECT_COLUMN_ID ? 'center' : this.ui.grid.actions.getAlign(column.id).align];
  }

  protected aggregateOf(column: GridColumn<TData>): string | null {
    const { grid } = this.ui;
    const node = this.node();
    if (node) {
      const value = node.group.aggregates?.[column.id];
      return value === undefined ? null : formatValue(value, undefined, column.columnDef.meta, grid.locale.code);
    }
    if (column.columnDef.meta?.aggregation) {
      return formatValue(getAggregatedValue(this.leaves(), column), undefined, column.columnDef.meta, grid.locale.code);
    }
    return null;
  }

  protected toggle(): void {
    toggleGroupRow(this.row());
  }

  protected onMouseDown(e: MouseEvent, column: GridColumn<TData>): void {
    if (e.button === 0 && column.id !== SELECT_COLUMN_ID) this.ui.grid.table.setFocusedCell(this.row().id, column.id);
  }

  protected onContextMenu(e: MouseEvent, column: GridColumn<TData>): void {
    if (!this.ui.props().cellContextMenu || column.id === SELECT_COLUMN_ID) return;
    e.preventDefault();
    this.ui.grid.table.setFocusedCell(this.row().id, column.id);
    this.ui.openCellMenu({ rowId: this.row().id, columnId: column.id, anchor: e.currentTarget as HTMLElement });
  }

  protected onToggle(e: MouseEvent): void {
    const { grid } = this.ui;
    const row = this.row();
    grid.selection.toggle(row.id, grid.rows.findIndex((r) => r.id === row.id), e.shiftKey);
  }
}
