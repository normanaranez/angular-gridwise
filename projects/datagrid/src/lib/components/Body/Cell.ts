import { afterNextRender, ChangeDetectionStrategy, Component, computed, effect, inject, Injector, input, untracked } from '@angular/core';
import { FlexRender, type RowData } from '@tanstack/angular-table';
import type { GridCell } from '../../types';
import { injectGridUi } from '../GridContext';
import { formatValue } from '../../core/format';
import { isSystemColumn } from '../../core/columns';
import { CellEditor } from '../../features/editing/CellEditor';
import type { EditingInternal } from '../../features/editing/useCellEditing';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

type Content =
  | { kind: 'text'; text: string }
  | { kind: 'render'; value: unknown; props: unknown }
  | { kind: 'error'; error: unknown };

/**
 * A body cell. Angular has no error boundaries: the cell runs the `cell` function and the accessor itself, inside a
 * `try`, and shows `locale.renderError` when they throw (React's `CellErrorBoundary`). A new value retries, as
 * React's `resetKey` does, because the content is a `computed` over it. Editing state comes in as inputs, as React's props.
 */
@Component({
  selector: '[gw-cell]',
  imports: [FlexRender, CellEditor],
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
    '[attr.data-editing]': "(editing() && editor() !== 'checkbox') || null",
    '[attr.data-edit-status]': "editStatus() === 'saving' ? 'saving' : null",
    '[attr.data-edit-error]': 'editError() ? true : null',
    '[attr.data-fill]': 'fillPreview() || null',
    '[attr.aria-busy]': "editStatus() === 'saving' || null",
    '[attr.aria-invalid]': 'editError() && !editing() ? true : null',
    '(dblclick)': 'onDoubleClick()',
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
    @if (editing() && editor() && editor() !== 'checkbox') {
      <div gw-cell-editor [row]="cell().row" [columnId]="cell().column.id" [meta]="meta()" [editor]="$any(editor())" [active]="!!editorActive()"></div>
    } @else {
    <div [class]="'dg-cell-content min-w-0 truncate ' + textAlign[align()]">
      <!-- No whitespace inside the cases: React's cells hold only their text, and textContent must match. -->
      @if (checkbox()) {
        <input
          type="checkbox"
          tabindex="-1"
          class="cursor-pointer accent-dg-accent"
          [attr.aria-label]="ui.grid.locale.editCell(ui.grid.getLabel(cell().column.id))"
          [checked]="checkboxValue()"
          (change)="onToggle($event)"
          (mousedown)="$event.stopPropagation()"
        />
      } @else {
      @switch (content().kind) {
        @case ('text') {<ng-container>{{ $any(content()).text }}</ng-container>}
        @case ('render') {<ng-template [flexRender]="$any(content()).value" [flexRenderProps]="$any(content()).props" let-value>{{ value }}</ng-template>}
        @case ('error') {<span class="text-dg-danger" role="img" [attr.aria-label]="ui.grid.locale.renderError" [attr.title]="ui.grid.locale.renderError">⚠ {{ ui.grid.locale.renderError }}</span>}
      }
      }
    </div>
    }
    @if (fillCorner()) {
      <!-- Mouse only: the keyboard fills with Mod+D. -->
      <span
        aria-hidden="true"
        data-dg-fill-handle=""
        (mousedown)="ui.fill.start($event)"
        [class]="'dg-fill-handle absolute end-0 bottom-0 z-10 size-[7px] cursor-crosshair border border-dg-bg bg-dg-accent ' + (ui.classNames().fillHandle ?? '')"
      ></span>
    }
    @if (editError() && !editing()) {
      <span class="ms-1 shrink-0 text-dg-danger" role="img" [attr.aria-label]="editError()" [attr.title]="editError()">⚠</span>
    }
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
  /** Editing state as inputs (React's props), so only the affected cells change. */
  readonly editable = input<boolean>();
  /** An editor is open in this cell; `editorActive` when it should hold focus. */
  readonly editing = input<boolean>();
  readonly editorActive = input<boolean>();
  readonly editStatus = input<'saving' | 'saved' | undefined>();
  readonly editError = input<string | undefined>();
  /** This cell shows the fill handle. */
  readonly fillCorner = input<boolean>();
  /** A fill drag would write into this cell. */
  readonly fillPreview = input<boolean>();

  private readonly injector = inject(Injector);
  private get edit(): EditingInternal<TData> {
    return this.ui.grid.editing as EditingInternal<TData>;
  }
  private readonly hasRenderer = computed(() => {
    const id = this.cell().column.id;
    return isSystemColumn(id) || (this.ui.grid.getColumnInfo(id)?.def as { cell?: unknown } | undefined)?.cell !== undefined;
  });
  protected readonly meta = computed(() => this.ui.grid.getColumnInfo(this.cell().column.id)?.meta ?? {});
  protected readonly editor = computed(() => (this.editable() ? this.edit.editorOf(this.cell().column.id) : undefined));
  protected readonly checkbox = computed(() => this.editor() === 'checkbox' && !this.hasRenderer());
  protected readonly checkboxValue = computed(() => {
    const cell = this.cell();
    return !!(this.editing() ? this.edit.getDraft(cell.row.id, cell.column.id) : cell.getValue());
  });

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
    () =>
      `dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[this.align()]}${this.fillCorner() ? ' relative' : ''} ${this.ui.classNames().cell ?? ''}`,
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
    if (this.editing()) return;
    if (e.button !== 0 || isSystemColumn(this.cell().column.id)) return;
    this.cell().getSelectionStartHandler()(e);
  }

  protected onDoubleClick(): void {
    if (!this.editable() || this.checkbox() || this.editing()) return;
    const cell = this.cell();
    const edit = this.edit;
    // A checkbox column with its own cell renderer has no checkbox to click: double-click toggles it.
    if (this.editor() === 'checkbox' && edit.mode === 'cell') edit.toggle(cell.row.id, cell.column.id);
    else edit.start(cell.row.id, cell.column.id);
  }

  protected onToggle(e: Event): void {
    const cell = this.cell();
    this.edit.toggle(cell.row.id, cell.column.id);
    // React's controlled checkbox: the box shows the state, also when the toggle changed nothing.
    const box = e.target as HTMLInputElement;
    afterNextRender(() => (box.checked = this.checkboxValue()), { injector: this.injector });
  }

  protected onMouseEnter(e: MouseEvent): void {
    if (this.ui.fill.dragging()) this.ui.fill.over(this.cell().row.id, this.cell().column.id);
    else if (this.ui.grid.table._isSelectingCells) this.cell().getSelectionExtendHandler()(e);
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
    const cell = this.cell();
    if (props.cellContextMenu && !isSystemColumn(cell.column.id)) {
      e.preventDefault();
      // Outside the selected range, the menu is about this cell: make it the focused one.
      if (!this.selected()) this.ui.grid.table.setFocusedCell(cell.row.id, cell.column.id);
      this.ui.openCellMenu({ rowId: cell.row.id, columnId: cell.column.id, anchor: e.currentTarget as HTMLElement });
    }
  }
}
