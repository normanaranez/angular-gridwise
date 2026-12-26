# Header Menu

Each header has a menu (the ⋮ button, <kbd>Shift</kbd>+<kbd>F10</kbd>, or the context-menu key) with sort, filter, pin, alignment, autosize, hide and reset, and rename with [`columnRenaming`](/features/column-renaming). Items are hidden when the column's meta turns the feature off.

`getContextMenuItems` returns the menu to show. It receives the default items, so you can keep, reorder, remove or add to them.

<gw-example name="HeaderMenu"></gw-example>

<gw-props-table of="ContextMenuItem"></gw-props-table>

## Cell menu

Add `cellContextMenu` and right-clicking a cell (or <kbd>Shift</kbd>+<kbd>F10</kbd> or the context-menu key on the focused cell) opens a menu with:

- **Copy** and **Copy with headers**: the cell, or the whole selected range when the cell is inside it.
- **Filter by "value"**: an equals filter on that column (the column's own filter type: text, number, date or set). Not on group rows.
- **Pin left**, **Pin right**, **Unpin** and **Autosize this column**.
- **Export CSV** and **Export Excel**, with the usual export scope.

<gw-example name="CellMenu"></gw-example>

`getContextMenuItems` is called for this menu too, with `kind: 'cell'`, the `row` and the cell's `value`. Without `cellContextMenu` the browser's own menu opens, and `onCellContextMenu` still fires in both cases. <kbd>Escape</kbd> closes the menu and returns focus to the cell.

<gw-props-table of="ContextMenuParams"></gw-props-table>
