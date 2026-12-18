import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, PLATFORM_ID, untracked } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import { injectGridUi } from '../../components/GridContext';
import type { ServerNode } from './serverGroups';

/**
 * The last row of a server group level: loading skeleton, or an error with Retry. When it
 * mounts (it is virtualized, so only near the end of what's loaded) it loads the next page.
 */
@Component({
  selector: '[gw-group-status-row]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'row',
    '[attr.aria-rowindex]': 'ui.headerRowCount() + index() + 1',
    '[attr.aria-level]': 'node().depth + 1',
    '[attr.aria-busy]': "error() ? null : 'true'",
    '[attr.data-row-id]': 'node().id',
    class: 'absolute start-0 top-0 flex items-center border-b border-dg-border',
    '[style.transform]': "'translateY(' + start() + 'px)'",
    '[style.width.px]': 'ui.layout().totalWidth',
    '[style.height.px]': 'ui.rowHeight()',
  },
  template: `
    @if (error()) {
      <div
        role="gridcell"
        [attr.aria-colspan]="ui.layout().displayColumns.length"
        class="sticky start-0 flex items-center gap-2 px-3 text-dg-danger"
        [style.padding-inline-start.px]="12 + node().depth * 16"
      >
        <span>{{ ui.grid.locale.groupLoadError }}</span>
        <button
          type="button"
          class="rounded-dg border border-dg-border px-2 py-0.5 text-xs text-dg-text hover:bg-dg-hover"
          (click)="ui.grid.serverGroups?.retry(node())"
        >
          {{ ui.grid.locale.retry }}
        </button>
      </div>
    } @else {
      @for (c of ui.layout().displayColumns.slice(0, 12); track c.id; let i = $index) {
        <div role="gridcell" class="dg-cell shrink-0" [style.width.px]="c.getSize()" [style.padding-inline-start.px]="i === 0 ? node().depth * 16 : null">
          <div class="dg-skeleton h-3 w-3/4 rounded"></div>
        </div>
      }
    }
  `,
})
export class GroupStatusRow<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly node = input.required<Extract<ServerNode, { __dgServer: 'more' }>>();
  readonly index = input.required<number>();
  readonly start = input.required<number>();
  protected readonly error = computed(() => this.node().status === 'error');

  constructor() {
    // Angular: effects run on the server too (React's don't); these load data and call the app, so only in the browser.
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    effect(() => {
      const node = this.node();
      // Angular: React's dependency list (node.id, node.status).
      void node.id;
      if (node.status === 'idle' || node.status === 'success') untracked(() => this.ui.grid.serverGroups?.loadMore(node));
    });
  }
}
