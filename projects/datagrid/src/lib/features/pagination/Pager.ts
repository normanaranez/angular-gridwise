import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { RowData } from '@tanstack/angular-table';
import { injectGridUi } from '../../components/GridContext';
import { Icon } from '../../components/Icons';

const DEFAULT_SIZES = [10, 25, 50, 100];

/**
 * The pager bar under the grid (`pagination`): page size, the rows shown, the page, and the page buttons. Port of
 * React's `Pager`; chevrons point the way pages go, so they flip in right-to-left layouts.
 */
@Component({
  selector: 'nav[gw-pager]',
  imports: [Icon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'ui.grid.locale.pagination',
    '[class]': "'flex flex-wrap items-center justify-end gap-x-4 gap-y-1 border-t border-dg-border px-2 py-1 text-xs ' + (ui.classNames().pager ?? '')",
  },
  template: `
    @if (view(); as v) {
      <label class="flex items-center gap-2">
        <span>{{ t().rowsPerPage }}</span>
        <select class="h-7 rounded-dg border border-dg-input-border bg-dg-input px-1" [value]="v.p.pageSize" (change)="setSize($event)">
          @for (n of v.options; track n) {
            <option [value]="n" [selected]="n === v.p.pageSize">{{ n }}</option>
          }
        </select>
      </label>
      <span>{{ t().pageRange(v.from, v.to, v.p.rowCount) }}</span>
      <span>{{ t().pageStatus(v.p.pageIndex + 1, v.p.pageCount) }}</span>
      <span class="flex items-center gap-0.5">
        <button type="button" [class]="button" [attr.aria-label]="t().firstPage" [title]="t().firstPage" [disabled]="!v.p.canPreviousPage" (click)="go(0)">
          <ng-container *ngTemplateOutlet="chevron; context: { back: true, double: true }" />
        </button>
        <button type="button" [class]="button" [attr.aria-label]="t().previousPage" [title]="t().previousPage" [disabled]="!v.p.canPreviousPage" (click)="go(v.p.pageIndex - 1)">
          <ng-container *ngTemplateOutlet="chevron; context: { back: true, double: false }" />
        </button>
        <button type="button" [class]="button" [attr.aria-label]="t().nextPage" [title]="t().nextPage" [disabled]="!v.p.canNextPage" (click)="go(v.p.pageIndex + 1)">
          <ng-container *ngTemplateOutlet="chevron; context: { back: false, double: false }" />
        </button>
        @if (v.p.pageCount !== undefined) {
          <button type="button" [class]="button" [attr.aria-label]="t().lastPage" [title]="t().lastPage" [disabled]="!v.p.canNextPage" (click)="go(v.p.pageCount - 1)">
            <ng-container *ngTemplateOutlet="chevron; context: { back: false, double: true }" />
          </button>
        }
      </span>
    }
    <ng-template #chevron let-back="back" let-double="double">
      <span aria-hidden="true" [class]="double ? 'flex -space-x-2' : 'flex'">
        <svg gwIcon="chevronRight" [width]="14" [height]="14" [attr.class]="back ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'"></svg>
        @if (double) {
          <svg gwIcon="chevronRight" [width]="14" [height]="14" [attr.class]="back ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'"></svg>
        }
      </span>
    </ng-template>
  `,
})
export class Pager<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  protected readonly button =
    'inline-flex h-7 w-7 items-center justify-center rounded-dg hover:bg-dg-hover disabled:pointer-events-none disabled:opacity-40';
  protected readonly t = computed(() => this.ui.grid.locale);

  protected readonly view = computed(() => {
    const { grid } = this.ui;
    const p = grid.pagination;
    if (!p) return null;
    const sizes = this.ui.props().pageSizeOptions ?? DEFAULT_SIZES;
    const options = sizes.includes(p.pageSize) ? sizes : [...sizes, p.pageSize].sort((a, b) => a - b);
    // While a server page loads there are no rows yet: show the range it will have.
    const loading = !grid.rows.length && grid.data.isFetching;
    const shown = loading ? Math.min(p.pageSize, Math.max(0, (p.rowCount ?? Infinity) - p.pageIndex * p.pageSize)) : grid.rows.length;
    const from = shown ? p.pageIndex * p.pageSize + 1 : 0;
    const to = p.pageIndex * p.pageSize + shown;
    return { p, options, from, to };
  });

  protected go(pageIndex: number): void {
    this.ui.grid.pagination?.setPagination({ pageIndex });
  }

  protected setSize(e: Event): void {
    this.ui.grid.pagination?.setPagination({ pageSize: Number((e.target as HTMLSelectElement).value) });
  }
}
