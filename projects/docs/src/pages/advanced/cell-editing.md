# Cell Editing <span class="ms-2 inline-block rounded bg-amber-100 px-2 py-0.5 align-middle text-xs font-semibold uppercase text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Advanced · Phase 2</span>

Let people change values right in the grid, the way they would in a spreadsheet. Mark a column `editable`, give the grid an `[onCellEdit]` function that saves the change, and the rest is built in: editors for text, numbers, dates, lists and checkboxes, validation, async saves with error states, paste from Excel or Google Sheets, clearing a range, undo and redo, and a row editing mode.

<gw-example name="CellEditing"></gw-example>

## Making columns editable

```ts
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', meta: { editable: true } },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number', editable: true } },
  // Only some rows: return false to lock a row.
  { accessorKey: 'salary', header: 'Salary', meta: { editable: (row) => row.status !== 'inactive' } },
];

```

```html
<gw-data-grid [columns]="columns" [data]="rows()" [getRowId]="getRowId" [onCellEdit]="save" />
```

Group rows, server group rows, folders that tree data creates for you, and the grid's own columns (checkboxes, expand arrows) are never editable. Use `getRowId`: edits are kept by row id, so they stay on the right row when the data is sorted, filtered or reloaded.

## Starting, saving and cancelling

| To | Press |
| --- | --- |
| Start editing | <kbd>Enter</kbd>, <kbd>F2</kbd>, double-click, or just start typing |
| Start with an empty cell | <kbd>Backspace</kbd> |
| Save and move down / up | <kbd>Enter</kbd> / <kbd>Shift</kbd>+<kbd>Enter</kbd> |
| Save and edit the next / previous cell | <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> |
| Cancel | <kbd>Escape</kbd> |
| Toggle a checkbox cell | <kbd>Space</kbd> or <kbd>Enter</kbd> |

Clicking somewhere else also saves. Typing a character on an editable cell always starts editing with it, even if that key is a grid shortcut.

## Editors

The editor comes from `meta.editor`, or from `meta.dataType` when it isn't set:

| `editor` | Default for | Notes |
| --- | --- | --- |
| `'text'` | text columns | |
| `'number'` | `dataType: 'number'` | Accepts `1234.5` and the user's locale format, such as `1.234,5` in German |
| `'date'` | `dataType: 'date'` | A date picker. Keeps your format: ISO strings stay strings, `Date` stays `Date` |
| `'checkbox'` | `dataType: 'boolean'` | Toggles in place, no editor to open |
| `'select'` | | Choices from `meta.editorOptions: [{ label, value }]` |
| your component | | See [Custom editors](#custom-editors) |

`meta.valueParser(text, row)` replaces the built-in parsing when you need your own (for example, `"12%"` → `0.12`). It's used for typing and for paste.

## Validation

`meta.validate(value, row)` returns an error message to block the edit, or `null` to accept it. An invalid value keeps the editor open with the message under it, and screen readers hear it.

```ts
{
  accessorKey: 'age',
  meta: {
    dataType: 'number',
    editable: true,
    validate: (v) => (typeof v === 'number' && v >= 18 ? null : 'Must be 18 or over'),
  },
}
```

## Saving

`onCellEdit` gets `{ row, rowId, columnId, oldValue, newValue, source }`. Return a Promise to save on a server:

- **While it saves** the cell shows the new value with a saving indicator.
- **If it rejects** the cell goes back to the old value and shows the error's message (or "Couldn't save this change"). Press <kbd>Escape</kbd> on the cell to dismiss it.
- **When it resolves** update your own `data`. Until you do, the grid keeps showing the edited value, so sorting, filtering, grouping, copy and export all see it.

```ts
// A field of your component, passed as [onCellEdit]="onCellEdit".
readonly onCellEdit = async ({ rowId, columnId, newValue }: CellEditParams<Person>) => {
  await api.update(rowId, { [columnId]: newValue }); // throw to reject
  this.rows.update((rows) => rows.map((r) => (r.id === rowId ? { ...r, [columnId]: newValue } : r)));
};
```

If the user edits the same cell again before a save finishes, the grid shows the newest value. If that save fails, the cell falls back to the newest earlier edit that didn't fail, or to your data. Your own code should do the same: when an older save finishes after a newer one started, don't write its value into your data. The example above keeps a counter per cell for this.

With `fetchPage` or `dataSource`, the edited value shows in place until the next `refresh()`, which brings in what the server now has.

## Paste, clear and undo

<gw-example name="SpreadsheetEditing"></gw-example>

- **Paste:** copy cells from Excel, Google Sheets or the grid itself, click a cell and press <kbd>Mod</kbd>+<kbd>V</kbd>. A block pastes from the top-left of the selected range (or the focused cell) and stops at the grid's edges. One copied value with a range selected fills the whole range. Cells that aren't editable, don't parse, or fail `validate` are skipped, and the grid tells screen reader users how many. Only rows you can see are changed: collapsed groups are never written into.
- **Clear:** select cells and press <kbd>Delete</kbd> (or <kbd>Backspace</kbd> with more than one cell selected). Text cells become `''`, others `null`.
- **Undo:** <kbd>Mod</kbd>+<kbd>Z</kbd> undoes the last change, edit or layout, in the order they happened. A whole paste or clear is one step. <kbd>Mod</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> redoes. Undo saves through your callbacks too, with `source: 'undo'` or `'redo'`. A failed save leaves no undo step.

Pastes, clears, undos of several cells and saved rows go to `onCellsEdit(edits)` as one batch when you pass it, so you can save them in one request. Without it, `onCellEdit` is called for each cell.

To turn pasting off, set `[hotkeys]="{ bindings: { paste: null } }"`. Paste uses the browser's own paste event, so it needs no clipboard permission and also works from the Edit menu.

## Row editing

With `editMode="row"`, editing a cell opens every editable cell of that row. <kbd>Tab</kbd> moves between them without saving, <kbd>Enter</kbd> saves the row as one batch (`source: 'row'`), <kbd>Escape</kbd> discards it, and moving to another row saves it. If a value is invalid the row stays open and the first invalid cell gets focus.

<gw-example name="RowEditing"></gw-example>

## Custom editors

`meta.editor` accepts a standalone component. Declare the inputs you need, named as `CellEditorProps`' fields: the draft `value`, `onChange`, `onCommit(move?)`, `onCancel`, the `ariaLabel` to put on its focusable element, and `initialText` when the user started editing by typing. The grid sets only the inputs your component declares.

<gw-example name="CustomEditor"></gw-example>

<gw-props-table of="CellEditorProps"></gw-props-table>

## From code

The grid's `startEditing(rowId, columnId)` method opens an editor, and `stopEditing()` saves it (`stopEditing({ cancel: true })` discards it). The headless `injectDataGrid` exposes everything as `grid.editing`.

## Styling and text

- The editor input has the `classNames.editor` slot and the `.dg-editor` class. Editing cells have `data-editing`, saving cells `data-edit-status="saving"`, and failed ones `data-edit-error`.
- All text is in the locale: `editCell`, `editSaving`, `editSaveFailed`, `editInvalid`, `pasteSkipped` and `cellsCleared`.

<gw-props-table of="GridEditingApi"></gw-props-table>
