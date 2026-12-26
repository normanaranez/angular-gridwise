# Column Renaming

Add `columnRenaming` and users can give columns their own titles. Choose **Rename column** in the header menu, or press <kbd>F2</kbd> on a header. <kbd>Enter</kbd> or clicking elsewhere saves, <kbd>Escape</kbd> cancels, and an empty name restores the original.

<gw-example name="ColumnRenaming"></gw-example>

```ts
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'email', header: 'Email', meta: { renamable: false } }, // keeps its title
];
```

```html
<gw-data-grid [columns]="columns" [data]="people" [getRowId]="getRowId" [columnRenaming]="true" />
```

- The new title is used everywhere the column is named: menus, sidebar, filters, group panel, CSV and Excel exports, copied headers and screen-reader labels.
- The column's `id` doesn't change, so sorting, filters and requests to your server work as before.
- Titles are saved with the layout and in saved views, in `config.columnLabels`, and can be undone. **Reset this column** restores the original.
- Column groups can be renamed too.
- A column whose `header` is your own component can't be renamed, because the new title would replace it. Allow it with `meta: { renamable: true }`.

## From your code

With `injectDataGrid`, call `grid.actions.renameColumn`. It works without `columnRenaming`, which only adds the menu item and the shortcut:

```ts
grid.actions.renameColumn('email', 'Work email');
grid.actions.renameColumn('email', undefined); // the original title
```

With `<gw-data-grid>`, titles are part of the layout: start with `[initialConfig]="{ columnLabels: { email: 'Work email' } }"`, or replace them later with `grid.setConfig({ columnLabels: {…} })` on the component. `(configChangeDetail)` reports each rename as `{ type: 'rename', columnId, from, to }`.
