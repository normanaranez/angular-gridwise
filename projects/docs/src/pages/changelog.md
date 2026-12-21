# Changelog

`@gridwise/angular` is the Angular port of `@gridwise/react` 4.6.1. Releases are made with Changesets; each one's notes are on the [GitHub releases page](https://github.com/normanaranez/angular-gridwise/releases).

## 1.0.1

- **Drag previews:** dragging a column header, a column in the sidebar or a group chip shows its label pill again. CDK's preview reset had cleared the pill's background, padding and border, so only the text moved over the grid. The header and sidebar pills sit at the dragged item's top-left corner, as in React.
- **README:** the package page on npm shows demos, screenshots, the feature list and examples.

## 1.0.0 (stable)

The first stable version: every feature, prop and test of `@gridwise/react` 4.6.1 is ported and proven. From here on, breaking changes come only in a major version. The API has no breaking changes from 0.2.1; one behaviour changes, below.

- **Column drag with the mouse** now works across header rows and pinned regions, as in React: let go outside its own run of siblings, a column lands at the nearest movable column with the same parent, where it used to snap back. A top-level column can pass a column group, and dropping it on a pinned column pins it to that side (unless it's `pinnable: false`).
- **`ng add`** adds the peer dependency `@angular/cdk` (at your app's Angular major) when your app doesn't have it, and installs it.

## 0.2.1

- Server rendering no longer reads a custom `storage` adapter or emits `configChange`: the stored layout and saved views load in the browser, as in React.

## 0.2.0 (first release)

The first version on npm, released before the port's final sign-off: everything below works and is tested, and the API may still change before 1.0 (on `0.x`, breaking changes are minor versions). 0.1.0 was never published.


- **The grid:** `<gw-data-grid>` with its header, virtualized rows and columns, row grouping with footer totals, selection, status bars, and loading, empty and error states (`gwEmptyState`, `gwLoadingState`, `gwErrorState` templates). The `DataGridRef` methods are on the component (`viewChild(DataGrid)`). Themes through `<gw-data-grid-theme>` or `provideDataGridTheme`.
- **The chrome:** the toolbar (search, saved views, undo and redo, density, export, shortcuts), header menus, column and floating filters with filter chips, the shortcuts dialog, the sidebar (columns, filters, row groups, views), keyboard navigation and column drag (pointer and keyboard).
- **Rows:** the pager, pinned rows, the group panel, master-detail panels (`gwDetail` template or `renderDetail`) and row drag.
- **Editing:** cell and row editing, validation, async saves, undo and redo, paste and clear, the fill handle and the cell menu.
- **`@gridwise/angular/headless`:** `injectDataGrid`, the grid without its UI.
- **`@gridwise/angular/angular-query`:** `injectGridInfiniteQuery`, server rows through TanStack Angular Query.
- **`ng add @gridwise/angular`:** adds the stylesheet to your app.
