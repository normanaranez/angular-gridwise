import { ChangeDetectionStrategy, Component, computed, effect, input, signal, untracked, viewChild, ViewContainerRef, type EmbeddedViewRef, type TemplateRef } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { GridRow } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { isSystemColumn } from '../../core/columns';
import { pageOffset } from '../../components/rows';

interface DetailContext<TData extends RowData> {
  $implicit: GridRow<TData>;
}

/**
 * Detail panel under an expanded row. It stays pinned to the visible width of the grid while the row scrolls
 * horizontally, and its height is measured. A row may only contain cells: the panel sits in one cell spanning the row.
 * Angular: no error boundaries, so the template's first render runs in a `try` (React's `CellErrorBoundary`); a new
 * row only updates the view's context, so the panel's inputs and focus survive a refresh.
 */
@Component({
  selector: '[gw-detail-row]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'gridcell',
    '[attr.aria-colspan]': 'row().getVisibleCells().length',
    'data-dg-detail': '',
    class: 'sticky start-0',
    '[style.width.px]': 'ui.scrollEl()?.clientWidth ?? null',
  },
  template: `
    <div
      role="region"
      [attr.aria-label]="ui.grid.locale.detailPanel(rowNumber())"
      class="overflow-auto border-b border-dg-border bg-dg-bg p-3"
      [style.height.px]="height()"
      (click)="$event.stopPropagation()"
      (mousedown)="$event.stopPropagation()"
      (dblclick)="$event.stopPropagation()"
      (keydown)="onKeyDown($event)"
    >
      <ng-container #outlet />
      @if (failed()) {<span class="text-dg-danger">{{ ui.grid.locale.renderError }}</span>}
    </div>
  `,
})
export class DetailRow<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly row = input.required<GridRow<TData>>();
  readonly index = input.required<number>();
  /**
   * The row's `aria-rowindex`. Angular: React leaves out pinned top rows and earlier pages, so its panel named a
   * different row than the one a screen reader announces (React finding, fixed with approval 2026-12-19).
   */
  protected readonly rowNumber = computed(
    () => this.ui.headerRowCount() + (this.ui.props().pinnedTopRows?.length ?? 0) + pageOffset(this.ui.grid) + this.index() + 1,
  );
  protected readonly failed = signal(false);
  private readonly outlet = viewChild.required('outlet', { read: ViewContainerRef });

  protected height(): number | null {
    const h = this.ui.props().detailHeight ?? 'auto';
    return h === 'auto' ? null : h;
  }

  constructor() {
    let view: EmbeddedViewRef<DetailContext<TData>> | undefined;
    let shown: TemplateRef<DetailContext<TData>> | undefined;
    effect(() => {
      const tpl = this.ui.props().renderDetail;
      const row = this.row();
      untracked(() => {
        if (view && tpl === shown) {
          view.context = { $implicit: row };
          return;
        }
        const outlet = this.outlet();
        outlet.clear();
        view = undefined;
        shown = tpl;
        this.failed.set(false);
        if (!tpl) return;
        try {
          view = outlet.createEmbeddedView(tpl, { $implicit: row });
          view.detectChanges();
        } catch {
          outlet.clear();
          view = undefined;
          this.failed.set(true);
        }
      });
    });
  }

  protected onKeyDown(e: KeyboardEvent): void {
    // No stopPropagation here: hotkeys listen on the document, so stopping the key would also silence a nested grid's
    // shortcuts. The grid ignores panel keys itself (isGridTarget).
    // Escape goes back to the row, unless something in the panel used it (a menu, a nested editor).
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    // A popup moved to the body is not inside the panel; its Escape is its own. So is the Escape of an open combobox
    // or menu button, which closes its popup.
    const panel = e.currentTarget as Element;
    const target = e.target as Element;
    if (!panel.contains(target)) return;
    const open = target.closest('[aria-expanded="true"]');
    if (open && panel.contains(open)) return;
    e.preventDefault();
    const row = this.row();
    const focused = this.ui.grid.table.getFocusedCell();
    const columnId =
      focused?.row.id === row.id ? focused.column.id : row.getVisibleCells().find((c) => !isSystemColumn(c.column.id))?.column.id;
    if (columnId) this.ui.focusCell(row.id, columnId);
  }
}
