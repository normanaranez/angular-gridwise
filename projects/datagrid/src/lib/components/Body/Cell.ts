import { ChangeDetectionStrategy, Component, computed, effect, input, untracked } from '@angular/core';
import { FlexRender, type RowData } from '@tanstack/angular-table';
import type { GridCell } from '../../types';
import { injectGridUi } from '../GridContext';
import { formatValue } from '../../core/format';
import { isSystemColumn } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

type Content =
  | { kind: 'text'; text: string }
  | { kind: 'render'; value: unknown; props: unknown }
  | { kind: 'error'; error: unknown };

/**
 * A body cell. Angular has no error boundaries: the cell runs the `cell` function and the accessor itself, inside a
 * `try`, and shows `locale.renderError` when they throw (React's `CellErrorBoundary`). A new value retries, as
 * React's `resetKey` does, because the content is a `computed` over it. Editing and the fill handle come with 4d.
 */
@Component({
  selector: '[gw-cell]',
  imports: [FlexRender],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'gridcell',
    '[attr.aria-colindex]': 'ariaColIndex()',
    '[attr.aria-selected]': 'selected() || null',
    '[attr.data-col-id]': 'cell().column.id',
    '[attr.data-range]': 'selected() || null',
    '[attr.data-focused]': 'focused() || null',
    '[attr.data-edge-top]': 'edges()?.top || null',
    '[attr.data-edge-bottom]': 'edges()?.bottom || null',
    '[attr.data-edge-start]': 'edges()?.left || null',
    '[attr.data-edge-end]': 'edges()?.right || null',
    '[attr.tabindex]': 'focused() ? 0 : -1',
    '[attr.data-bg]': 'bg() ? true : null',
    '(mousedown)': 'onMouseDown($event)',
    '(mouseenter)': 'onMouseEnter($event)',
    '(click)': 'onClick($event)',
    '(contextmenu)': 'onContextMenu($event)',
    '[class]': 'cls()',
    '[style.width.px]': 'width()',
    '[style.min-height.px]': 'rowHeight() ?? null',
    // A variable, not background-color, so the stylesheet can still paint hover, selection and ranges over it.
    '[style.--dg-cell-bg]': 'bg() ?? null',
  },
  template: `
    <div [class]="'dg-cell-content min-w-0 truncate ' + textAlign[align()]">
      <!-- No whitespace inside the cases: React's cells hold only their text, and textContent must match. -->
      @switch (content().kind) {
        @case ('text') {<ng-container>{{ $any(content()).text }}</ng-container>}
        @case ('render') {<ng-template [flexRender]="$any(content()).value" [flexRenderProps]="$any(content()).props" let-value>{{ value }}</ng-template>}
        @case ('error') {<span class="text-dg-danger" role="img" [attr.aria-label]="ui.grid.locale.renderError" [attr.title]="ui.grid.locale.renderError">⚠ {{ ui.grid.locale.renderError }}</span>}
      }
    </div>
  `,
})
export class Cell<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly cell = input.required<GridCell<TData>>();
  readonly align = input.required<'left' | 'center' | 'right'>();
  readonly ariaColIndex = input.required<number | undefined>();
  readonly selected = input.required<boolean>();
  readonly focused = input.required<boolean>();
  readonly edges = input.required<{ top: boolean; bottom: boolean; left: boolean; right: boolean } | null>();
  readonly rowHeight = input.required<number | undefined>();
  readonly width = input.required<number>();
  /** `meta.cellBgColor` resolved for this cell. */
  readonly bg = input<string | undefined>();

  protected readonly textAlign = textAlign;

  protected readonly content = computed<Content>(() => {
    const cell = this.cell();
    const column = cell.column;
    const info = this.ui.grid.getColumnInfo(column.id);
    const hasRenderer = isSystemColumn(column.id) || (info?.def as { cell?: unknown } | undefined)?.cell !== undefined;
    try {
      const value = cell.getValue();
      if (!hasRenderer) return { kind: 'text', text: formatValue(value, cell.row.original, column.columnDef.meta, this.ui.grid.locale.code) };
      const props = cell.getContext();
      const def = column.columnDef.cell as unknown;
      return { kind: 'render', value: typeof def === 'function' ? (def as (p: unknown) => unknown)(props) : def, props };
    } catch (error) {
      return { kind: 'error', error: error ?? new Error('Unknown render error') };
    }
  });

  protected readonly cls = computed(
    () => `dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[this.align()]} ${this.ui.classNames().cell ?? ''}`,
  );

  constructor() {
    effect(() => {
      const c = this.content();
      if (c.kind !== 'error') return;
      const cell = untracked(this.cell);
      untracked(() => this.ui.onRenderError?.(c.error, { rowId: cell.row.id, columnId: cell.column.id }));
    });
  }

  protected onMouseDown(e: MouseEvent): void {
    if (e.button !== 0 || isSystemColumn(this.cell().column.id)) return;
    this.cell().getSelectionStartHandler()(e);
  }

  protected onMouseEnter(e: MouseEvent): void {
    if (this.ui.grid.table._isSelectingCells) this.cell().getSelectionExtendHandler()(e);
  }

  protected onClick(e: MouseEvent): void {
    const cell = this.cell();
    this.ui.props().onCellClick?.({ row: cell.row, columnId: cell.column.id, value: cell.getValue(), event: e });
  }

  protected onContextMenu(e: MouseEvent): void {
    const props = this.ui.props();
    if (props.onCellContextMenu) {
      e.preventDefault();
      const cell = this.cell();
      props.onCellContextMenu({ row: cell.row, columnId: cell.column.id, value: cell.getValue(), event: e });
    }
  }
}
