import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, input, output } from '@angular/core';
import { flexRenderComponent, injectFlexRenderContext, type CellContext, type RowData } from '@tanstack/angular-table';
import type { GridFeatures } from '../../core/features';
import type { GridColumnDef } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { SELECT_COLUMN_ID } from '../../core/columns';

/**
 * A controlled checkbox: `<input type="checkbox" gw-checkbox [checked] (toggled)>`. Like React's controlled input, the
 * box always ends up showing `checked`: the browser toggles it, and after the next render it is set back to the state.
 * Angular: not `preventDefault()`, because under Zone.js change detection runs inside the click's dispatch, and the
 * browser's undo of a prevented click then overwrites the value Angular just wrote (and never rewrites it).
 */
@Component({
  // On <input>, so its checked/indeterminate/disabled properties bind (like Icon's svg[gwIcon]).
  selector: 'input[gw-checkbox]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'size-4 cursor-pointer accent-[var(--dg-accent)]',
    '[checked]': 'checked()',
    '[indeterminate]': '!!indeterminate()',
    '[disabled]': '!!disabled()',
    '[attr.aria-label]': 'label()',
    readonly: '',
    '(mousedown)': '$event.stopPropagation()',
    '(click)': 'onClick($event)',
  },
  template: '',
})
export class Checkbox {
  readonly checked = input.required<boolean>();
  readonly indeterminate = input<boolean>();
  readonly label = input.required<string>();
  readonly disabled = input<boolean>();
  readonly toggled = output<MouseEvent>();
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected onClick(e: MouseEvent): void {
    e.stopPropagation();
    this.toggled.emit(e);
    // A toggle that changes no state leaves the bindings as they were, so they would never undo the browser's toggle.
    afterNextRender(
      () => {
        this.el.nativeElement.checked = this.checked();
        this.el.nativeElement.indeterminate = !!this.indeterminate();
      },
      { injector: this.injector },
    );
  }
}

@Component({
  selector: 'gw-select-all-checkbox',
  imports: [Checkbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    @if (ui.grid.options.selectionMode === 'multiple') {
      <input
        type="checkbox"
        gw-checkbox
        [checked]="all()"
        [indeterminate]="selectedLoaded() > 0 && !all()"
        [label]="ui.grid.locale.selectAllRows"
        (toggled)="onToggle()"
      />
    }
  `,
})
export class SelectAllCheckbox {
  protected readonly ui = injectGridUi();
  // With tree data or grouping, "all" includes rows inside collapsed parents and groups.
  private readonly loadedIds = computed(() => this.ui.grid.allRowIds);
  protected readonly selectedLoaded = computed(() => this.loadedIds().filter((id) => this.ui.grid.selection.isSelected(id)).length);
  protected readonly all = computed(() => this.loadedIds().length > 0 && this.selectedLoaded() === this.loadedIds().length);

  protected onToggle(): void {
    const { selection } = this.ui.grid;
    if (this.all()) selection.clear();
    else selection.setRows(this.loadedIds(), true);
  }
}

@Component({
  selector: 'gw-row-checkbox',
  imports: [Checkbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <input
      type="checkbox"
      gw-checkbox
      [checked]="state() === 'checked'"
      [indeterminate]="state() === 'mixed'"
      [disabled]="!selectable()"
      [label]="ui.grid.locale.selectRow"
      (toggled)="onToggle($event)"
    />
  `,
})
export class RowCheckbox<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  private readonly ctx = injectFlexRenderContext<CellContext<GridFeatures, TData, unknown>>();
  protected readonly state = computed(() => this.ui.grid.selection.checkState(this.ctx.row.id));
  protected readonly selectable = computed(() => {
    const { grid } = this.ui;
    const row = this.ctx.row;
    const filler = grid.tree?.model.fillers.has(row.original) ?? false;
    return grid.options.isRowSelectable && !filler ? grid.options.isRowSelectable(row.original) : true;
  });

  // Shift-click ranges use the row's position on screen (row.index is its index among siblings).
  protected onToggle(e: MouseEvent): void {
    const { grid } = this.ui;
    const row = this.ctx.row;
    grid.selection.toggle(row.id, grid.rows.findIndex((r) => r.id === row.id), e.shiftKey);
  }
}

/** The checkbox column, pinned to the start edge. */
export function createSelectionColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: SELECT_COLUMN_ID,
    size: 44,
    minSize: 44,
    maxSize: 44,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => flexRenderComponent(SelectAllCheckbox),
    cell: () => flexRenderComponent(RowCheckbox),
    meta: { label: 'Selection', align: 'center', headerAlign: 'center', exportable: false, movable: false },
  } as GridColumnDef<TData>;
}
