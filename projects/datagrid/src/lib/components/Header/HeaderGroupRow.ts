import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { HeaderGroup, RowData } from '@tanstack/angular-table';
import type { GridFeatures } from '../../core/features';
import type { GridHeader } from '../../types';
import { injectGridUi } from '../GridContext';
import { HeaderCell, PlaceholderHeaderCell } from './HeaderCell';
import { NgTemplateOutlet } from '@angular/common';

type Group<TData extends RowData> = HeaderGroup<GridFeatures, TData>;

/** Center headers that overlap the rendered column window, plus the leading spacer width. */
export function windowHeaders<TData extends RowData>(
  headers: GridHeader<TData>[],
  range: [number, number],
): { offset: number; headers: GridHeader<TData>[] } {
  let x = 0;
  let offset = -1;
  const out: GridHeader<TData>[] = [];
  for (const h of headers) {
    const w = h.getSize();
    if (x + w > range[0] && x < range[1]) {
      if (offset < 0) offset = x;
      out.push(h);
    }
    x += w;
  }
  return { offset: Math.max(0, offset), headers: out };
}

/** Angular: React's `RegionHeaders` is the `region` template; its per-parent sortable runs come with 4b. */
@Component({
  selector: '[gw-header-group-row]',
  imports: [HeaderCell, PlaceholderHeaderCell, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'row',
    '[attr.aria-rowindex]': 'level() + 1',
    class: 'flex',
    '[style.height.px]': 'ui.headerHeight()',
    '[style.width.px]': 'ui.layout().totalWidth',
  },
  template: `
    <ng-template #region let-headers>
      @for (h of headers; track h.id) {
        @if (h.isPlaceholder) {
          <div gw-placeholder-header-cell [width]="h.getSize()"></div>
        } @else {
          <div
            gw-header-cell
            [header]="h"
            [rowSpan]="h.subHeaders.length ? 1 : level() - h.column.depth + 1"
            [ariaColIndex]="ui.layout().ariaColIndex.get(h.getLeafHeaders()[0]?.column.id ?? h.column.id)"
          ></div>
        }
      }
    </ng-template>
    @if (ui.layout().start.length) {
      <div class="dg-pinned-start sticky start-0 z-20 flex bg-dg-header" [style.width.px]="ui.layout().startWidth">
        <ng-container [ngTemplateOutlet]="region" [ngTemplateOutletContext]="{ $implicit: start()?.headers ?? [] }" />
      </div>
    }
    <div class="flex" [style.width.px]="ui.layout().centerWidth">
      <div aria-hidden="true" class="shrink-0" [style.width.px]="win().offset"></div>
      <ng-container [ngTemplateOutlet]="region" [ngTemplateOutletContext]="{ $implicit: win().headers }" />
    </div>
    @if (ui.layout().end.length) {
      <div class="dg-pinned-end sticky end-0 z-20 flex bg-dg-header" [style.width.px]="ui.layout().endWidth">
        <ng-container [ngTemplateOutlet]="region" [ngTemplateOutletContext]="{ $implicit: end()?.headers ?? [] }" />
      </div>
    }
    <ng-content />
  `,
})
export class HeaderGroupRow<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly level = input.required<number>();
  readonly start = input<Group<TData> | undefined>();
  readonly center = input<Group<TData> | undefined>();
  readonly end = input<Group<TData> | undefined>();
  protected readonly win = computed(() => windowHeaders(this.center()?.headers ?? [], this.ui.layout().centerRange));
}
