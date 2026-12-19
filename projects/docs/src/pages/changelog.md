# Changelog

`@gridwise/angular` is the Angular port of `@gridwise/react` 4.6.1. Releases are made with Changesets; each one's notes are on the [GitHub releases page](https://github.com/normanaranez/angular-gridwise/releases).

## 0.2.0 (first release)

The first version on npm, released before the port's final sign-off: everything below works and is tested, and the API may still change before 1.0 (on `0.x`, breaking changes are minor versions). 0.1.0 was never published.


- **The grid:** `<gw-data-grid>` with its header, virtualized rows and columns, row grouping with footer totals, selection, status bars, and loading, empty and error states (`gwEmptyState`, `gwLoadingState`, `gwErrorState` templates). The `DataGridRef` methods are on the component (`viewChild(DataGrid)`). Themes through `<gw-data-grid-theme>` or `provideDataGridTheme`.
- **The chrome:** the toolbar (search, saved views, undo and redo, density, export, shortcuts), header menus, column and floating filters with filter chips, the shortcuts dialog, the sidebar (columns, filters, row groups, views), keyboard navigation and column drag (pointer and keyboard).
- **Rows:** the pager, pinned rows, the group panel, master-detail panels (`gwDetail` template or `renderDetail`) and row drag.
- **Editing:** cell and row editing, validation, async saves, undo and redo, paste and clear, the fill handle and the cell menu.
- **`@gridwise/angular/headless`:** `injectDataGrid`, the grid without its UI.
- **`@gridwise/angular/angular-query`:** `injectGridInfiniteQuery`, server rows through TanStack Angular Query.
- **`ng add @gridwise/angular`:** adds the stylesheet to your app.
