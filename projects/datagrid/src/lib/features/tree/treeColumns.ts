import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, type TemplateRef } from '@angular/core';
import { flexRenderComponent, type RowData } from '@tanstack/angular-table';
import type { GridColumnDef, GridRow, TreeDataCommonOptions } from '../../types';
import { asShape, resolveColumnId, type ColumnDefShape } from '../../core/columns';
import { aggregate } from '../grouping/aggregations';
import { injectGridUi } from '../../components/GridContext';
import { Icon } from '../../components/Icons';
import { leafDescendantsOf, TREE_COLUMN_ID, type TreeModel } from './treeData';
import { SET_LEAF_READER } from '../editing/overlay';

/** Mutable holder so column accessors always read the latest tree. */
export interface TreeRef<TData> {
  current: TreeModel<TData> | null;
}

/** Reads `a.b.c` from an object, like TanStack's `accessorKey`. */
function readPath(row: unknown, key: string): unknown {
  let value: unknown = row;
  for (const part of key.split('.')) {
    if (value === null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

/**
 * Wraps every leaf column's accessor for tree data: filler rows (no data) read
 * as `undefined`, and columns with `meta.aggregation` show the aggregate of a
 * parent's leaf rows, so sorting, filtering and export all see the same value.
 */
export function wrapColumnsForTree<TData extends RowData>(
  defs: ReadonlyArray<GridColumnDef<TData>>,
  tree: TreeRef<TData>,
): GridColumnDef<TData>[] {
  const wrap = (shape: ColumnDefShape): ColumnDefShape => {
    if (shape.columns?.length) return { ...shape, columns: shape.columns.map(wrap) };
    const { accessorFn, accessorKey } = shape;
    if (typeof accessorFn !== 'function' && typeof accessorKey !== 'string') return shape;
    const read = (row: TData, index: number): unknown =>
      typeof accessorFn === 'function'
        ? (accessorFn as (row: TData, index: number) => unknown)(row, index)
        : readPath(row, accessorKey as string);
    const base = (row: TData, index: number): unknown => (tree.current?.fillers.has(row) ? undefined : read(row, index));
    const agg = shape.meta?.aggregation;
    // Editable columns get a leaf reader that sees edits (set by the edit overlay).
    let leafRead = base;
    const wrapped = (row: TData, index: number): unknown => {
      const model = tree.current;
      if (agg && model && (model.children.get(row)?.length ?? 0) > 0) {
        return aggregate(agg, leafDescendantsOf(model, row).map((leaf) => leafRead(leaf, 0)));
      }
      return base(row, index);
    };
    if (agg) {
      (wrapped as typeof wrapped & { [SET_LEAF_READER]?: unknown })[SET_LEAF_READER] = (fn: (row: TData, index: number) => unknown) => {
        leafRead = fn;
      };
    }
    const next: ColumnDefShape = { ...shape, id: resolveColumnId(shape), accessorFn: wrapped };
    delete next.accessorKey;
    return next;
  };
  return defs.map((def) => wrap(asShape(def)) as unknown as GridColumnDef<TData>);
}

/** The tree column's cell: indentation, expand button, label and child count. */
@Component({
  selector: 'gw-tree-cell',
  imports: [Icon, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="flex min-w-0 items-center gap-1" [style.padding-inline-start.px]="row().depth * 18">
      @if (row().getCanExpand()) {
        <button
          type="button"
          tabindex="-1"
          [attr.aria-label]="row().getIsExpanded() ? grid.locale.collapseRow : grid.locale.expandRow"
          [attr.aria-expanded]="row().getIsExpanded()"
          (mousedown)="$event.stopPropagation()"
          (click)="toggle($event)"
          class="shrink-0 rounded p-0.5 text-dg-muted hover:bg-dg-hover rtl:[&>svg]:-scale-x-100"
        >
          <svg [gwIcon]="row().getIsExpanded() ? 'chevronDown' : 'chevronRight'"></svg>
        </button>
      } @else {
        <span aria-hidden="true" class="inline-block w-5 shrink-0"></span>
      }
      <!-- No whitespace around the label: React's cell holds only its text, and textContent must match. -->
      <span class="min-w-0 truncate">@if (labelTemplate(); as template) {<ng-container *ngTemplateOutlet="template; context: { $implicit: row(), label: label() }" />} @else {<ng-container>{{ labelText() }}</ng-container>}</span>
      @if (options()?.showChildCount && childCount() > 0) {
        <span class="shrink-0 text-dg-muted">({{ childCount() }})</span>
      }
    </span>
  `,
})
export class TreeCell<TData extends RowData> {
  readonly row = input.required<GridRow<TData>>();
  readonly label = input.required<string>();
  readonly getOptions = input.required<() => TreeDataCommonOptions<TData>['column']>();
  readonly tree = input.required<TreeRef<TData>>();
  protected readonly grid = injectGridUi<TData>().grid;
  protected readonly options = computed(() => this.getOptions()());
  private readonly rendered = computed(() => {
    const render = this.options()?.renderLabel;
    return render ? render(this.row(), this.label()) : this.label();
  });
  protected readonly labelText = computed(() => {
    const out = this.rendered();
    return typeof out === 'string' ? out : '';
  });
  protected readonly labelTemplate = computed(() => {
    const out = this.rendered();
    return typeof out === 'string' ? null : (out as TemplateRef<{ $implicit: GridRow<TData>; label: string }>);
  });
  protected readonly childCount = computed(() => this.tree().current?.children.get(this.row().original)?.length ?? 0);

  protected toggle(event: MouseEvent): void {
    event.stopPropagation();
    this.row().toggleExpanded();
  }
}

/** The automatic tree column: indentation, expand button and the row's label. */
export function createTreeColumn<TData extends RowData>(
  getOptions: () => TreeDataCommonOptions<TData>['column'],
  header: string,
  labelOf: (row: TData) => string,
  tree: TreeRef<TData>,
): GridColumnDef<TData> {
  const shape: ColumnDefShape = {
    id: TREE_COLUMN_ID,
    header,
    accessorFn: (row: TData) => labelOf(row),
    size: getOptions()?.size ?? 260,
    minSize: getOptions()?.minSize ?? 120,
    cell: (ctx: { row: GridRow<TData>; getValue: () => unknown }) =>
      flexRenderComponent(TreeCell<TData>, { inputs: { row: ctx.row, label: String(ctx.getValue() ?? ''), getOptions, tree } }),
    meta: {
      label: header,
      filterType: 'text',
      // Exports show the hierarchy with indentation.
      exportValue: (value: unknown, row: unknown) =>
        `${'    '.repeat(tree.current?.depth.get(row as TData) ?? 0)}${String(value ?? '')}`,
    },
  };
  return shape as unknown as GridColumnDef<TData>;
}
