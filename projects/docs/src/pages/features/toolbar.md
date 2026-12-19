# Toolbar

The toolbar sits above the grid. By default it shows only the search box. Turn on the other controls with `toolbarControls`:

| Key | Control | Default |
| --- | --- | --- |
| `search` | Quick search across every column | `true` |
| `undoRedo` | Undo and redo buttons | `false` |
| `density` | Density picker: compact, standard, comfortable | `false` |
| `export` | Export button and menu (CSV, Excel) | `false` |
| `shortcuts` | Keyboard shortcuts button | `false` |

```html
<gw-data-grid
  [columns]="columns"
  [data]="rows"
  [getRowId]="getRowId"
  [toolbarControls]="{ undoRedo: true, density: true, export: true, shortcuts: true }"
/>
```

A hidden control's [shortcut](/hotkeys) still works: <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Z</kbd> still undoes, and the export shortcut still opens the export menu. The **Views** button follows `views`, `storage` and the sidebar's Views tab, not this input. Hide the whole toolbar with `[showToolbar]="false"`, or wrap or replace it with a `gwToolbar` template. To build your own controls outside the grid, see [External controls](/features/external-controls).

The sidebar opens from its own button strip, so the toolbar has no sidebar toggle: `sidebarToggle` is deprecated and does nothing; it is kept for parity with `@gridwise/react`.

The examples in these docs turn every control on.

<gw-example name="ToolbarControls"></gw-example>

<gw-props-table of="ToolbarControls"></gw-props-table>
