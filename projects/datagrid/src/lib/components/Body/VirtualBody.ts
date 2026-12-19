import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, PLATFORM_ID, untracked } from '@angular/core';
import { injectThrottler } from '@tanstack/angular-pacer';
import type { RowData } from '@tanstack/angular-table';
import { injectGridUi } from '../GridContext';
import { Row, SkeletonRow } from './Row';
import { isNearEnd } from '../../features/infinite/useInfiniteRows';
import { isServerNode, type ServerNode } from '../../features/grouping/serverGroups';
import { GroupCells } from '../../features/grouping/GroupRow';
import { GroupStatusRow } from '../../features/grouping/GroupStatusRow';

export const LOADING_MORE_ROWS = 3;

/** The virtualized body. Triggers the next page when the user scrolls near the end. */
@Component({
  selector: '[gw-virtual-body]',
  imports: [Row, SkeletonRow, GroupCells, GroupStatusRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'rowgroup',
    '[class]': "'relative ' + (ui.classNames().body ?? '')",
    '[style.height.px]': 'ui.rowVirtualizer.getTotalSize() + (showEnd() ? 32 : 0)',
    '[style.width.px]': 'ui.layout().totalWidth',
  },
  template: `
    @for (item of items(); track item.key) {
      @if (ui.grid.rows[item.index]; as row) {
        @if (moreNode(row.original); as node) {
          <div gw-group-status-row [node]="node" [start]="item.start" [index]="item.index"></div>
        } @else if (ui.grid.isGroupRow(row)) {
          <!-- React's GroupRow: a Row whose children replace the cells. -->
          <div gw-row [row]="row" [index]="item.index" [start]="item.start" [selected]="false" [cells]="false">
            @if (ui.layout().start.length) {
              <div gw-group-cells class="sticky start-0 z-10 flex" [style.width.px]="ui.layout().startWidth" [row]="row" [columns]="ui.layout().start" [first]="firstColumn()"></div>
            }
            <div gw-group-cells class="flex" [style.width.px]="ui.layout().centerWidth" [row]="row" [columns]="ui.layout().visibleCenter" [first]="firstColumn()" [offset]="ui.layout().centerOffset"></div>
            @if (ui.layout().end.length) {
              <div gw-group-cells class="sticky end-0 z-10 flex" [style.width.px]="ui.layout().endWidth" [row]="row" [columns]="ui.layout().end" [first]="firstColumn()"></div>
            }
          </div>
        } @else {
          <div gw-row [row]="row" [index]="item.index" [start]="item.start" [selected]="ui.grid.selection.isSelected(row.id)"
            [detail]="!!ui.props().renderDetail && row.getCanExpand() && row.getIsExpanded()"
          ></div>
        }
      } @else {
        <div gw-skeleton-row [start]="item.start" [index]="item.index"></div>
      }
    }
    @if (showEnd()) {
      <div
        class="absolute start-0 flex h-8 items-center justify-center text-xs text-dg-muted"
        [style.top.px]="ui.rowVirtualizer.getTotalSize()"
        [style.width.px]="endWidth()"
      >
        {{ ui.grid.locale.endOfData }}
      </div>
    }
  `,
})
export class VirtualBody<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly threshold = input.required<number>();

  protected readonly items = computed(() => this.ui.rowVirtualizer.getVirtualItems());
  private readonly lastIndex = computed(() => {
    const items = this.items();
    return items[items.length - 1]?.index ?? -1;
  });
  private endFired = false;
  protected readonly firstColumn = computed(() => this.ui.layout().displayColumns.find((c) => !c.id.startsWith('__'))?.id);

  protected moreNode(original: unknown): Extract<ServerNode, { __dgServer: 'more' }> | null {
    return isServerNode(original) && original.__dgServer === 'more' ? original : null;
  }

  protected readonly showEnd = computed(() => {
    const { data, rows } = this.ui.grid;
    return data.isServer && !data.hasNextPage && rows.length > 0 && data.status === 'success';
  });
  protected readonly endWidth = computed(() => Math.min(this.ui.layout().totalWidth, this.ui.scrollEl()?.clientWidth ?? this.ui.layout().totalWidth));

  // Throttled "near the bottom" check (scroll fires far more often than needed).
  private readonly check = injectThrottler(
    (last: number) => {
      const { rows, data } = this.ui.grid;
      if (!isNearEnd(last, rows.length, this.threshold())) return;
      if (data.hasNextPage && !data.isFetching && data.status !== 'error') data.fetchNextPage();
      if (!data.hasNextPage && rows.length > 0 && last >= rows.length - 1 && !this.endFired) {
        this.endFired = true;
        this.ui.props().onScrollEnd?.();
      }
    },
    { wait: 100, leading: true, trailing: true },
  );

  constructor() {
    // Angular: effects run on the server too (React's don't); these load data and call the app, so only in the browser.
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    effect(() => {
      const last = this.lastIndex();
      const count = this.ui.grid.rows.length;
      // Angular: React's dependency list.
      void this.ui.grid.data.hasNextPage;
      void this.ui.grid.data.isFetching;
      if (last >= 0 || count === 0) untracked(() => this.check.maybeExecute(last));
    });

    effect(() => {
      if (this.ui.grid.data.hasNextPage) this.endFired = false;
    });

    // Server groups page through "more" rows, which load when they mount. Start the ones within `threshold` rows below
    // the window too, like the top-level infinite scroll does.
    effect(() => {
      const serverGroups = this.ui.grid.serverGroups;
      const rows = this.ui.grid.rows;
      const lastIndex = this.lastIndex();
      const threshold = this.threshold();
      if (!serverGroups || lastIndex < 0) return;
      const end = Math.min(rows.length - 1, lastIndex + threshold);
      untracked(() => {
        for (let i = lastIndex + 1; i <= end; i++) {
          const node = rows[i]?.original;
          if (isServerNode(node) && node.__dgServer === 'more' && (node.status === 'idle' || node.status === 'success')) {
            serverGroups.loadMore(node);
          }
        }
      });
    });
  }
}
