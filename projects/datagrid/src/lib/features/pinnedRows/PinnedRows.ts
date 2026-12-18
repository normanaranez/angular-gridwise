import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FlexRender, injectTable, tableFeatures, type ColumnDef, type RowData } from '@tanstack/angular-table';
import type { GridColumn } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { formatValue } from '../../core/format';
import { isSystemColumn } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
// Pinned rows only need cells: no sorting, filtering or other features.
const pinnedFeatures = tableFeatures({});

interface PinnedCell {
  id: string;
  width: number;
  cls: string;
  kind: 'none' | 'text' | 'render';
  text?: string;
  value?: unknown;
  props?: unknown;
}

/**
 * `pinnedTopRows` and `pinnedBottomRows`. Port of React's `PinnedRows`. They render from their own core-only table over
 * the same column definitions, so custom `cell` renderers get a real cell context, and the data rows' sorting, filters,
 * selection and export never see them. They carry `data-pinned` and no `data-row-id`, so row lookups by id can't
 * confuse them with data rows.
 */
@Component({
  selector: '[gw-pinned-rows]',
  imports: [FlexRender, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'rowgroup',
    '[class]': "side() === 'bottom' ? 'border-t-2 border-dg-border' : 'border-b-2 border-dg-border'",
    '[style.width.px]': 'ui.layout().totalWidth',
  },
  template: `
    @for (row of rows(); track row.id; let i = $index) {
      <div
        role="row"
        [attr.aria-rowindex]="rowIndexStart() + i"
        [attr.data-pinned]="side()"
        [class]="'flex bg-dg-header ' + (ui.classNames().pinnedRow ?? '')"
      >
        @if (ui.layout().start.length) {
          <div class="dg-pinned-start sticky start-0 z-10 flex bg-dg-header" [style.width.px]="ui.layout().startWidth">
            @for (c of row.start; track c.id) {
              <ng-container *ngTemplateOutlet="cellTpl; context: { $implicit: c }" />
            }
          </div>
        }
        <div class="flex" [style.width.px]="ui.layout().centerWidth">
          <div aria-hidden="true" class="shrink-0" [style.width.px]="ui.layout().centerOffset"></div>
          @for (c of row.center; track c.id) {
            <ng-container *ngTemplateOutlet="cellTpl; context: { $implicit: c }" />
          }
        </div>
        @if (ui.layout().end.length) {
          <div class="dg-pinned-end sticky end-0 z-10 flex bg-dg-header" [style.width.px]="ui.layout().endWidth">
            @for (c of row.end; track c.id) {
              <ng-container *ngTemplateOutlet="cellTpl; context: { $implicit: c }" />
            }
          </div>
        }
      </div>
    }
    <ng-template #cellTpl let-c>
      <div role="gridcell" [attr.data-col-id]="c.id" [class]="c.cls" [style.width.px]="c.width" [style.height.px]="ui.rowHeight()">
        <!-- No whitespace inside the cases: textContent must match React's. -->
        <div class="dg-cell-content min-w-0 truncate">@switch (c.kind) {
          @case ('text') {<ng-container>{{ c.text }}</ng-container>}
          @case ('render') {<ng-template [flexRender]="c.value" [flexRenderProps]="c.props" let-value>{{ value }}</ng-template>}
        }</div>
      </div>
    </ng-template>
  `,
})
export class PinnedRows<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly side = input.required<'top' | 'bottom'>();
  readonly rowIndexStart = input.required<number>();

  private readonly table = injectTable(() => {
    const props = this.ui.props();
    return {
      features: pinnedFeatures,
      columns: props.columns as ColumnDef<typeof pinnedFeatures, TData>[],
      data: (this.side() === 'top' ? props.pinnedTopRows : props.pinnedBottomRows) ?? [],
      getRowId: (_row: TData, index: number) => String(index),
    };
  });

  protected readonly rows = computed(() => {
    const { grid } = this.ui;
    const layout = this.ui.layout();
    return this.table.getRowModel().rows.map((row) => {
      const cells = new Map(row.getAllCells().map((c) => [c.column.id, c]));
      const cell = (c: GridColumn<TData>): PinnedCell => {
        const base = {
          id: c.id,
          width: c.getSize(),
          cls: `dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[grid.actions.getAlign(c.id).align]}`,
        };
        const pc = isSystemColumn(c.id) ? undefined : cells.get(c.id);
        if (!pc) return { ...base, kind: 'none' };
        const hasRenderer = (grid.getColumnInfo(c.id)?.def as { cell?: unknown } | undefined)?.cell !== undefined;
        if (!hasRenderer) return { ...base, kind: 'text', text: formatValue(pc.getValue(), row.original, c.columnDef.meta, grid.locale.code) };
        const props = pc.getContext();
        const def = pc.column.columnDef.cell as unknown;
        return { ...base, kind: 'render', value: typeof def === 'function' ? (def as (p: unknown) => unknown)(props) : def, props };
      };
      return { id: `pinned-${this.side()}:${row.id}`, start: layout.start.map(cell), center: layout.visibleCenter.map(cell), end: layout.end.map(cell) };
    });
  });
}
