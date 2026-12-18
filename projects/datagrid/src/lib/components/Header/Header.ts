import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import { injectGridUi } from '../GridContext';
import { HeaderGroupRow } from './HeaderGroupRow';

/**
 * Sticky header: grouped header rows. Angular: the floating filter row and the column drag and drop context come
 * with Phase 4b.
 */
@Component({
  selector: '[gw-header]',
  imports: [HeaderGroupRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'rowgroup',
    'data-dg-sticky': 'top',
    '[class]': "'sticky top-0 z-30 bg-dg-header ' + (ui.classNames().header ?? '')",
    '[style.width.px]': 'ui.layout().totalWidth',
  },
  template: `
    @for (level of levels(); track level) {
      <div gw-header-group-row [level]="level" [start]="start()[level]" [center]="center()[level]" [end]="end()[level]"></div>
    }
  `,
})
export class Header<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  protected readonly start = computed(() => this.ui.grid.table.getStartHeaderGroups());
  protected readonly center = computed(() => this.ui.grid.table.getCenterHeaderGroups());
  protected readonly end = computed(() => this.ui.grid.table.getEndHeaderGroups());
  protected readonly levels = computed(() =>
    Array.from({ length: Math.max(this.start().length, this.center().length, this.end().length) }, (_, i) => i),
  );
}
