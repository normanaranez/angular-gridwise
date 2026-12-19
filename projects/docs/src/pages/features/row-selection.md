# Row Selection

Set `selectionMode` to `"single"` or `"multiple"`. Click to select, <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+click to toggle, <kbd>Shift</kbd>+click for a range, <kbd>Space</kbd> on a focused row to toggle. `checkboxSelection` adds a checkbox column with a tri-state "select all".

<gw-example name="RowSelection"></gw-example>

## Across pages

With infinite loading, "select all" offers to select every row on the server, not just the loaded ones. The selection is then stored as "all except these ids":

```ts
type SelectionState =
  | { mode: 'some'; selectedIds: string[] }
  | { mode: 'all'; excludedIds: string[] };
```

<gw-example name="SelectAcrossPages"></gw-example>
