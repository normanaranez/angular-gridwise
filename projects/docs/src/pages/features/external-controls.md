# External Controls

Everything the built-in toolbar and sidebar do can be called from your own controls, so you can design them however you like and place them anywhere outside the grid. Hide the built-in ones with `[showToolbar]="false"` and `[sidebar]="{ buttons: false }"`, then call the grid's methods: get the component with `viewChild(DataGrid)`, or a template variable (`#grid`).

<gw-example name="ExternalControls"></gw-example>

| Control | Call |
| --- | --- |
| Search | `grid.setSearch(text)` (an empty string clears it) |
| Columns, Filters, Views panels | `grid.openSidebar('columns' \| 'filters' \| 'views')`, `grid.closeSidebar()` |
| Saved views | `grid.views`: `state.views`, `activeView`, `modified`, `apply(id)`, `saveAsNew(name)`, `saveActive()`, `rename(id, name)`, `duplicate(id)`, `remove(id)`, `setDefault(id)`, `clearActive()` |
| Undo, redo | `grid.undo()`, `grid.redo()`, `grid.canUndo()`, `grid.canRedo()` |
| Export | `grid.exportData({ format: 'csv' \| 'xlsx' })` |
| Keyboard shortcuts | `grid.openShortcuts()` |
| Density | `grid.setConfig({ density: 'compact' })` |

```html
<input type="search" (input)="grid.setSearch($any($event.target).value)" />
<button (click)="grid.openSidebar('filters')">Filters</button>
<button (click)="grid.views.saveAsNew('My view')">Save view</button>
<button (click)="grid.exportData({ format: 'csv' })">Export</button>

<gw-data-grid
  #grid
  [columns]="columns"
  [data]="rows"
  [getRowId]="getRowId"
  [showToolbar]="false"
  [sidebar]="{ buttons: false, tabs: ['columns', 'filters', 'views'] }"
/>
```

- `openSidebar()` without a tab opens the last panel shown. A tab the sidebar doesn't show opens the first one, and nothing opens while the sidebar is off (`sidebar.enabled: false`).
- With `buttons: false`, closing a panel returns focus to the control that opened it.
- To keep your controls in step (Undo disabled, the current view), copy what they show from the grid in `(configChange)` and after calling a `views` action, as the example does. `grid.views` is live: it shows a change as soon as the action returns.
- The grid's [shortcuts](/hotkeys) keep working: <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>B</kbd> still toggles the sidebar.
