import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { ContextMenuItem, GridColumnMeta } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { Menu, type MenuEntry } from '../../components/Menu/Menu';
import { formatValue } from '../../core/format';
import { isServerNode } from '../grouping/serverGroups';
import { getFilterType } from '../filter/ColumnFilter';
import { toDayKey, toText, type ColumnFilterValue } from '../filter/filterFns';
import { getCopyValue } from '../export/buildExportTable';
import { toTsv, writeClipboard } from '../range/clipboard';

export interface CellMenuTarget {
  rowId: string;
  columnId: string;
  anchor: HTMLElement;
}

/** The equals filter for one cell value, in the shape of the column's filter. */
function equalsFilter(value: unknown, meta: GridColumnMeta | undefined): ColumnFilterValue | undefined {
  const type = getFilterType(meta);
  if (type === 'set') return { kind: 'set', values: [toText(value)] };
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value) ? { kind: 'number', op: 'equals', value } : undefined;
  if (type === 'date') {
    const day = toDayKey(value);
    return day ? { kind: 'date', op: 'on', value: day } : undefined;
  }
  return { kind: 'text', op: 'equals', value: toText(value) };
}

/** The grid's right-click menu on a cell (`cellContextMenu`). */
@Component({
  selector: 'gw-cell-menu',
  imports: [Menu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    @if (model(); as m) {
      <gw-menu [open]="true" [anchor]="target().anchor" [container]="ui.portal() ?? null" (closed)="closed.emit()" [items]="m.items" [label]="m.label" />
    }
  `,
})
export class CellMenu<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly target = input.required<CellMenuTarget>();
  readonly closed = output<void>();

  protected readonly model = computed((): { items: MenuEntry[]; label: string } | null => {
    const ui = this.ui;
    const { grid } = ui;
    const target = this.target();
    const t = grid.locale;
    const row = grid.table.getRow(target.rowId, true);
    const column = grid.table.getColumn(target.columnId);
    if (!row || !column) return null;
    const id = column.id;
    const meta = column.columnDef.meta;
    const value = row.getValue(id);
    const label = grid.getLabel(id);
    const isData = !grid.isGroupRow(row) && !isServerNode(row.original);
    // Inside a selected range, Copy takes the whole range; anywhere else, just this cell.
    const inRange = target.anchor.hasAttribute('data-range') && grid.table.getSelectedCellCount() > 1;
    const copy = (withHeaders: boolean) => {
      if (inRange) return void ui.copyRange(withHeaders);
      // A group row's cell shows a label and a count, not a column value: copy what it shows.
      const text = isData ? getCopyValue(value, row.original, meta) : (target.anchor.textContent ?? '');
      void writeClipboard(toTsv(withHeaders ? [[label], [text]] : [[text]]));
    };

    const items: MenuEntry[] = [
      { id: 'copy', label: t.copy, onSelect: () => copy(false) },
      { id: 'copyWithHeaders', label: t.copyWithHeaders, onSelect: () => copy(true) },
    ];
    const filter = isData && column.getCanFilter() && value !== null && value !== undefined && value !== '' ? equalsFilter(value, meta) : undefined;
    if (filter) {
      const shown = formatValue(value, row.original, meta, t.code);
      items.push({ id: 'filterByValue', label: t.filterByValue(shown), separatorBefore: true, onSelect: () => grid.actions.setColumnFilter(id, filter) });
    }
    if (meta?.pinnable !== false) {
      const side = grid.actions.getPinSide(id);
      items.push(
        { id: 'pinLeft', label: t.pinLeft, icon: 'pin', checked: side === 'left', separatorBefore: true, onSelect: () => grid.actions.pinColumn(id, 'left') },
        { id: 'pinRight', label: t.pinRight, checked: side === 'right', onSelect: () => grid.actions.pinColumn(id, 'right') },
        { id: 'unpin', label: t.unpin, disabled: !side, onSelect: () => grid.actions.pinColumn(id, false) },
      );
    }
    if (meta?.resizable !== false) {
      items.push({ id: 'autosize', label: t.autosizeColumn, icon: 'columns', separatorBefore: meta?.pinnable === false, onSelect: () => ui.autosize([id]) });
    }
    items.push(
      { id: 'exportCsv', label: t.exportCsv, icon: 'download', separatorBefore: true, onSelect: () => void ui.exportData({ format: 'csv' }) },
      { id: 'exportExcel', label: t.exportExcel, onSelect: () => void ui.exportData({ format: 'xlsx' }) },
    );

    const custom = ui.getContextMenuItems;
    const shownItems = custom
      ? custom({
          kind: 'cell',
          columnId: id,
          row,
          value,
          defaultItems: items.map(
            (i): ContextMenuItem => ({
              id: i.id,
              label: i.label,
              onSelect: i.onSelect,
              ...(i.disabled ? { disabled: i.disabled } : {}),
              ...(i.separatorBefore ? { separatorBefore: i.separatorBefore } : {}),
            }),
          ),
        }).map((i) => ({ ...items.find((x) => x.id === i.id), ...i }) as MenuEntry)
      : items;

    return {
      items: shownItems,
      label: `${label}: ${isData ? formatValue(value, row.original, meta, t.code) : (target.anchor.textContent ?? '')}`,
    };
  });
}
