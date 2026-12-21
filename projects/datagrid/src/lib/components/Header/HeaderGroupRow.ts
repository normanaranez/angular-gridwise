import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CdkDrag, CdkDragPreview, CdkDropList } from '@angular/cdk/drag-drop';
import { ColumnDndContext } from '../../features/dnd/HeaderDndContext';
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

const PLACEHOLDER = '__placeholder__';

/** Angular: React's `RegionHeaders` is the `region` template. */
@Component({
  selector: '[gw-header-group-row]',
  imports: [HeaderCell, PlaceholderHeaderCell, NgTemplateOutlet, CdkDrag, CdkDragPreview, CdkDropList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'row',
    '[attr.aria-rowindex]': 'level() + 1',
    class: 'flex',
    '[style.height.px]': 'ui.headerHeight()',
    '[style.width.px]': 'ui.layout().totalWidth',
  },
  template: `
    <!-- React's RegionHeaders: each run of same-parent headers is its own drop list, so a column only moves among its siblings. -->
    <ng-template #region let-headers>
      @for (run of runs(headers); track $index) {
        @if (run.parentId === placeholder) {
          @for (h of run.headers; track h.id) {
            <div gw-placeholder-header-cell [width]="h.getSize()"></div>
          }
        } @else {
          <div
            class="flex"
            cdkDropList
            cdkDropListOrientation="horizontal"
            [cdkDropListData]="run.ids"
            [cdkDropListLockAxis]="dnd?.axis() === 'free' ? null : 'x'"
            [cdkDropListDisabled]="!dnd"
            (cdkDropListDropped)="dnd?.drop($event)"
          >
            <!-- Inline, not a shared template: cdkDrag finds its list through DI, which follows where a template is declared. -->
            @for (h of run.headers; track h.id) {
              <div
                gw-header-cell
                cdkDrag
                [cdkDragData]="h.column.id"
                [attr.data-dg-dnd]="dnd?.token"
                [attr.data-dg-dnd-id]="h.column.id"
                [cdkDragDisabled]="!dnd || !ui.grid.actions.canMoveColumn(h.column.id)"
                (cdkDragStarted)="dnd?.started($event)"
                (cdkDragMoved)="dnd?.moved($event)"
                [header]="h"
                [rowSpan]="h.subHeaders.length ? 1 : level() - h.column.depth + 1"
                [ariaColIndex]="ui.layout().ariaColIndex.get(h.getLeafHeaders()[0]?.column.id ?? h.column.id)"
                [siblings]="run.ids"
              >
                <!-- CDK resets background, border and padding on the preview root (@layer cdk-resets), so the pill is a child; matchSize keeps it at the item's top-left, as React's DragOverlay. -->
                <ng-template cdkDragPreview [matchSize]="true">
                  <div><div class="rounded-dg bg-dg-menu px-3 py-1.5 font-semibold text-dg-text shadow-dg-menu">{{ ui.grid.getLabel(h.column.id) }}</div></div>
                </ng-template>
              </div>
            }
          </div>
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
  protected readonly dnd = inject(ColumnDndContext, { optional: true });
  protected readonly placeholder = PLACEHOLDER;
  protected readonly win = computed(() => windowHeaders(this.center()?.headers ?? [], this.ui.layout().centerRange));

  /** Splits a region's headers into runs of the same parent (placeholders form their own runs). */
  protected runs(headers: GridHeader<TData>[]): { parentId: string | null; headers: GridHeader<TData>[]; ids: string[] }[] {
    const { grid } = this.ui;
    const runs: { parentId: string | null; headers: GridHeader<TData>[]; ids: string[] }[] = [];
    for (const h of headers) {
      const parentId = h.isPlaceholder ? PLACEHOLDER : (grid.columnIndex.get(h.column.id)?.parentId ?? null);
      const last = runs[runs.length - 1];
      if (last && last.parentId === parentId) {
        last.headers.push(h);
        last.ids.push(h.column.id);
      } else runs.push({ parentId, headers: [h], ids: [h.column.id] });
    }
    return runs;
  }
}
