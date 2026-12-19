import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { RowData } from '@tanstack/angular-table';
import type { GridColumn } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { formatValue } from '../../core/format';
import { getAggregatedValue, leafRowsOf } from './useRowGrouping';
import { combineAggregates } from './serverGroups';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;

/** Pinned footer with `meta.aggregation` totals over every loaded (filtered) row. */
@Component({
  selector: '[gw-footer-totals]',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'rowgroup',
    'data-dg-sticky': 'bottom',
    class: 'sticky bottom-0 z-20 border-t-2 border-dg-border bg-dg-header',
    '[style.width.px]': 'ui.layout().totalWidth',
  },
  template: `
    <ng-template #cells let-columns>
      @for (c of columns; track c.id) {
        <div
          role="gridcell"
          [class]="'dg-cell flex shrink-0 items-center border-e border-dg-border font-semibold ' + justifyOf(c)"
          [style.width.px]="c.getSize()"
          [style.height.px]="ui.rowHeight()"
        >
          {{ contentOf(c) }}
        </div>
      }
    </ng-template>
    <div role="row" class="flex">
      @if (ui.layout().start.length) {
        <div class="dg-pinned-start sticky start-0 z-10 flex bg-dg-header" [style.width.px]="ui.layout().startWidth">
          <ng-container [ngTemplateOutlet]="cells" [ngTemplateOutletContext]="{ $implicit: ui.layout().start }" />
        </div>
      }
      <div class="flex" [style.width.px]="ui.layout().centerWidth">
        <div aria-hidden="true" class="shrink-0" [style.width.px]="ui.layout().centerOffset"></div>
        <ng-container [ngTemplateOutlet]="cells" [ngTemplateOutletContext]="{ $implicit: ui.layout().visibleCenter }" />
      </div>
      @if (ui.layout().end.length) {
        <div class="dg-pinned-end sticky end-0 z-10 flex bg-dg-header" [style.width.px]="ui.layout().endWidth">
          <ng-container [ngTemplateOutlet]="cells" [ngTemplateOutletContext]="{ $implicit: ui.layout().end }" />
        </div>
      }
    </div>
  `,
})
export class FooterTotals<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  private readonly leaves = computed(() => this.ui.grid.rows.flatMap(leafRowsOf));
  private readonly first = computed(() => this.ui.layout().displayColumns.find((c) => !c.id.startsWith('__'))?.id);

  protected justifyOf(c: GridColumn<TData>): string {
    return justify[this.ui.grid.actions.getAlign(c.id).align];
  }

  protected contentOf(c: GridColumn<TData>): string {
    const { grid } = this.ui;
    const agg = c.columnDef.meta?.aggregation;
    if (c.id === this.first() && !agg) return grid.locale.total;
    if (!agg) return '';
    return formatValue(
      grid.serverGroups ? combineAggregates(agg, grid.serverGroups.topGroups, c.id) : getAggregatedValue(this.leaves(), c),
      undefined,
      c.columnDef.meta,
      grid.locale.code,
    );
  }
}
