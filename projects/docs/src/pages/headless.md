# Headless

`injectDataGrid` from `@gridwise/angular/headless` is the grid without its UI. Call it in an injection context (a field or the constructor) with a function returning the options; signals read inside it are tracked. You get the TanStack table, the rows, the config with persistence, undo and redo, selection, views and all the column actions, and you render whatever markup you like.

<gw-example name="Headless"></gw-example>

<gw-props-table of="DataGridInstance"></gw-props-table>

<gw-props-table of="GridActions"></gw-props-table>

## Undo and redo

`grid.history` is the same timeline the built-in grid uses: cell edits and layout changes, in the order they happened.

```html
<button [disabled]="!grid.history.canUndo" (click)="grid.history.undo()">Undo</button>
<button [disabled]="!grid.history.canRedo" (click)="grid.history.redo()">Redo</button>
```

## Helpers

The headless entry also exports the pure helpers: filter matching (`matchFilter`, `matchGlobal`, …), row selection helpers, CSV and TSV writers (`toCsv`, `toTsv`, `parseTsv`), `configsEqual` and the storage adapters. Every type on the instance (`GridConfigApi`, `RowSelectionApi`, `TreeState`, …) is exported too.

Everything else you need is on the `injectDataGrid` instance.
