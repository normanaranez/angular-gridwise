import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { ContextMenuItem, GridColumn } from '../../types';
import { injectGridUi, type GridUiContextValue } from '../GridContext';
import { Menu, type MenuEntry } from '../Menu/Menu';
import { getLeafIds, TREE_COLUMN_ID } from '@gridwise/core';

/** Builds the header menu entries for a column, honouring its `meta` flags. `onRename` adds **Rename column**. Angular: React's `useHeaderMenuItems`. */
export function headerMenuItems<TData extends RowData>(
  ui: GridUiContextValue<TData>,
  column: GridColumn<TData>,
  isGroup: boolean,
  onRename?: () => void,
): MenuEntry[] {
  const { grid, formatHotkey } = ui;
  const t = grid.locale;
  const meta = column.columnDef.meta ?? {};
  const id = column.id;
  const sorted = column.getIsSorted();
  const pinSide = grid.actions.getPinSide(id);
  const align = grid.actions.getAlign(id);
  const node = grid.columnIndex.get(id);
  const leafIds = node ? getLeafIds(node) : [id];
  const items: MenuEntry[] = [];

  if (!isGroup && column.getCanSort()) {
    items.push(
      { id: 'sortAsc', label: t.sortAscending, icon: 'arrowUp', checked: sorted === 'asc', onSelect: () => column.toggleSorting(false) },
      { id: 'sortDesc', label: t.sortDescending, icon: 'arrowDown', checked: sorted === 'desc', onSelect: () => column.toggleSorting(true) },
      { id: 'sortClear', label: t.clearSort, disabled: !sorted, onSelect: () => column.clearSorting() },
    );
  }
  if (!isGroup && column.getCanFilter()) {
    items.push({
      id: 'filter',
      label: t.filter,
      icon: 'filter',
      shortcut: formatHotkey('openFilter'),
      separatorBefore: items.length > 0,
      onSelect: () => ui.filterOpenFor.set(id),
    });
  }
  if (meta.pinnable !== false) {
    items.push(
      { id: 'pinLeft', label: t.pinLeft, icon: 'pin', checked: pinSide === 'left', shortcut: formatHotkey('cyclePin'), separatorBefore: true, onSelect: () => grid.actions.pinColumn(id, 'left') },
      { id: 'pinRight', label: t.pinRight, checked: pinSide === 'right', onSelect: () => grid.actions.pinColumn(id, 'right') },
      { id: 'unpin', label: t.unpin, disabled: !pinSide, onSelect: () => grid.actions.pinColumn(id, false) },
    );
  }
  if (onRename) {
    items.push({ id: 'rename', label: t.renameColumn, shortcut: 'F2', separatorBefore: items.length > 0, onSelect: onRename });
  }
  const target = isGroup ? 'header' : 'cell';
  const current = isGroup ? align.headerAlign : align.align;
  items.push(
    { id: 'alignLeft', label: t.alignLeft, icon: 'alignLeft', checked: current === 'left', shortcut: formatHotkey('alignLeft'), separatorBefore: true, onSelect: () => grid.actions.setAlign(id, target, 'left') },
    { id: 'alignCenter', label: t.alignCenter, icon: 'alignCenter', checked: current === 'center', shortcut: formatHotkey('alignCenter'), onSelect: () => grid.actions.setAlign(id, target, 'center') },
    { id: 'alignRight', label: t.alignRight, icon: 'alignRight', checked: current === 'right', shortcut: formatHotkey('alignRight'), onSelect: () => grid.actions.setAlign(id, target, 'right') },
  );
  if (meta.resizable !== false) {
    items.push(
      { id: 'autosize', label: t.autosizeColumn, icon: 'columns', separatorBefore: true, onSelect: () => ui.autosize(leafIds) },
      { id: 'autosizeAll', label: t.autosizeAll, onSelect: () => ui.autosize() },
      { id: 'sizeColumnsToFit', label: t.sizeColumnsToFit, onSelect: () => ui.sizeColumnsToFit() },
    );
  }
  if (!isGroup && ui.props().showGroupPanel && grid.groupingEnabled) {
    const grouped = (grid.config.grouping ?? []).includes(id);
    items.push({
      id: 'group',
      label: grouped ? t.ungroup : t.groupBy,
      onSelect: () =>
        grid.actions.setGrouping(
          grouped ? (grid.config.grouping ?? []).filter((g) => g !== id) : [...(grid.config.grouping ?? []), id],
        ),
    });
  }
  if (meta.hideable !== false) {
    items.push({ id: 'hide', label: t.hideColumn, icon: 'close', separatorBefore: true, onSelect: () => grid.actions.setVisibility([id], false) });
  }
  const tree = grid.tree;
  if (tree && id === TREE_COLUMN_ID) {
    items.push(
      { id: 'expandAll', label: t.expandAll, separatorBefore: true, onSelect: tree.expandAll },
      { id: 'collapseAll', label: t.collapseAll, onSelect: tree.collapseAll },
    );
  }
  items.push(
    { id: 'reset', label: t.resetColumn, separatorBefore: meta.hideable === false, onSelect: () => grid.actions.resetColumn(id) },
    { id: 'resetAll', label: t.resetColumns, onSelect: () => grid.actions.resetColumns() },
  );

  const custom = ui.getContextMenuItems;
  if (!custom) return items;
  const defaults: ContextMenuItem[] = items.map((i) => ({
    id: i.id,
    label: i.label,
    onSelect: i.onSelect,
    ...(i.disabled ? { disabled: i.disabled } : {}),
    ...(i.shortcut ? { shortcut: i.shortcut } : {}),
    ...(i.separatorBefore ? { separatorBefore: i.separatorBefore } : {}),
  }));
  return custom({ kind: 'header', columnId: id, defaultItems: defaults }).map((i) => {
    const original = items.find((x) => x.id === i.id);
    return { ...original, ...i } as MenuEntry;
  });
}

@Component({
  selector: 'gw-header-menu',
  imports: [Menu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <gw-menu
      [open]="open()"
      [anchor]="anchor()"
      [container]="ui.portal() ?? null"
      (closed)="closed.emit()"
      [items]="items()"
      [label]="ui.grid.locale.columnMenu(ui.grid.getLabel(column().id))"
      placement="bottom-end"
    />
  `,
})
export class HeaderMenu<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly column = input.required<GridColumn<TData>>();
  readonly isGroup = input.required<boolean>();
  readonly anchor = input.required<HTMLElement | null | undefined>();
  readonly open = input.required<boolean>();
  /** Starts renaming the column; left out when it can't be renamed. */
  readonly rename = input<(() => void) | undefined>();
  readonly closed = output<void>();
  protected readonly items = computed(() => headerMenuItems(this.ui, this.column(), this.isGroup(), this.rename()));
}
