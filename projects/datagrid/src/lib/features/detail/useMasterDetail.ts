import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { flexRenderComponent, injectFlexRenderContext, type CellContext, type RowData } from '@tanstack/angular-table';
import type { GridFeatures } from '../../core/features';
import type { GridColumnDef, GridRow } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { Icon } from '../../components/Icons';
import { EXPAND_COLUMN_ID } from '../../core/columns';

@Component({
  selector: 'gw-expand-toggle',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <!-- \`hasDetail\` said no: an empty cell. -->
    @if (row().getCanExpand()) {
      <!-- The grid keeps one tab stop (the focused cell); keyboard users toggle with the toggleExpand hotkey (Alt+Enter). -->
      <button
        type="button"
        [attr.aria-label]="expanded() ? ui.grid.locale.collapseRow : ui.grid.locale.expandRow"
        [attr.aria-expanded]="expanded()"
        tabindex="-1"
        (mousedown)="$event.stopPropagation()"
        (click)="onClick($event)"
        class="rounded p-0.5 hover:bg-dg-hover"
      ><svg [gwIcon]="expanded() ? 'chevronDown' : 'chevronRight'"></svg></button>
    }
  `,
})
export class ExpandToggle<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  private readonly ctx = injectFlexRenderContext<CellContext<GridFeatures, TData, unknown>>();
  protected readonly row = computed(() => this.ctx.row as GridRow<TData>);
  protected readonly expanded = computed(() => this.row().getIsExpanded());

  protected onClick(e: MouseEvent): void {
    e.stopPropagation();
    const props = this.ui.props();
    setDetail(this.ui.grid.table as unknown as DetailTable<TData>, this.row(), !this.expanded(), detailModeOf(props), detailToggleOf(props));
  }
}

@Component({
  selector: 'gw-detail-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<span class="dg-sr">{{ ui.grid.locale.detailColumn }}</span>`,
})
export class DetailHeader {
  protected readonly ui = injectGridUi();
}

/** The table methods master-detail needs (kept small so the helpers are easy to test and type). */
export interface DetailTable<TData extends RowData> {
  setExpanded: (updater: Record<string, boolean>) => void;
  getCoreRowModel: () => { rows: GridRow<TData>[]; rowsById: Record<string, GridRow<TData>> };
}
interface DetailOptions<TData> {
  detailExpandMode?: 'single' | 'multiple' | undefined;
  onDetailExpandedChange?: ((row: TData, expanded: boolean) => void) | undefined;
}
export const detailModeOf = (o: DetailOptions<never>): 'single' | 'multiple' => o.detailExpandMode ?? 'multiple';
export const detailToggleOf = <TData>(o: DetailOptions<TData>): OnToggle<TData> => o.onDetailExpandedChange;
type OnToggle<TData> = ((row: TData, expanded: boolean) => void) | undefined;

// From the rows, not the state: it can be `true` (all) and keep ids of rows that are gone. Runs per click, not per render.
const openIds = <TData extends RowData>(table: DetailTable<TData>): string[] =>
  table.getCoreRowModel().rows.filter((r) => r.getIsExpanded()).map((r) => r.id);

/**
 * Opens or closes a row's detail panel: the expand button, the hotkey and the ref all come here, so `hasDetail`,
 * `detailExpandMode` and `onDetailExpandedChange` apply the same way. In `single` mode opening one closes the others.
 */
export function setDetail<TData extends RowData>(
  table: DetailTable<TData>,
  row: GridRow<TData>,
  expanded: boolean,
  mode: 'single' | 'multiple',
  onToggle: OnToggle<TData>,
): void {
  // Closing always works, even for a row whose `hasDetail` turned false while it was open.
  if ((expanded && !row.getCanExpand()) || row.getIsExpanded() === expanded) return;
  const open = openIds(table);
  if (expanded && mode === 'single') {
    const byId = table.getCoreRowModel().rowsById;
    table.setExpanded({ [row.id]: true });
    for (const id of open) {
      const other = byId[id];
      if (other) onToggle?.(other.original, false);
    }
  } else {
    const next = Object.fromEntries(open.map((id) => [id, true]));
    if (expanded) next[row.id] = true;
    else delete next[row.id];
    table.setExpanded(next);
  }
  onToggle?.(row.original, expanded);
}

/** Opens every panel that has a detail (`multiple` mode only) or closes them all. */
export function setAllDetails<TData extends RowData>(
  table: DetailTable<TData>,
  expanded: boolean,
  mode: 'single' | 'multiple',
  onToggle: OnToggle<TData>,
): void {
  if (expanded && mode === 'single') return;
  const open = new Set(openIds(table));
  const rows = table.getCoreRowModel().rows.filter((r) => r.getCanExpand());
  const changed = rows.filter((r) => open.has(r.id) !== expanded);
  table.setExpanded(expanded ? Object.fromEntries(rows.map((r) => [r.id, true])) : {});
  for (const r of changed) onToggle?.(r.original, expanded);
}

export function createExpandColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: EXPAND_COLUMN_ID,
    size: 40,
    minSize: 40,
    maxSize: 40,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => flexRenderComponent(DetailHeader),
    cell: () => flexRenderComponent(ExpandToggle),
    meta: { label: 'Expand', align: 'center', exportable: false, movable: false },
  } as GridColumnDef<TData>;
}
