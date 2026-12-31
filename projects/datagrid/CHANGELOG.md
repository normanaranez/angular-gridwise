# @gridwise/angular

## 1.10.1

### Patch Changes

- [#56](https://github.com/normanaranez/angular-gridwise/pull/56) [`33187c9`](https://github.com/normanaranez/angular-gridwise/commit/33187c9de32420760bdc8699516303af39ef5695) Thanks [@normanaranez](https://github.com/normanaranez)! - `aria-rowcount` now counts the rows left by a search or filter on client data, instead of all rows. A letter typed in the search box just as the previous search is applied is now searched for too, instead of only showing in the box.

## 1.10.0

### Minor Changes

- [#52](https://github.com/normanaranez/angular-gridwise/pull/52) [`755dc6a`](https://github.com/normanaranez/angular-gridwise/commit/755dc6a8caf4425fd0205102c3b4bd6428850d19) Thanks [@normanaranez](https://github.com/normanaranez)! - - `density` on `<gw-data-grid-theme>` and `provideDataGridTheme` now works: it is the density each grid below it starts with. A grid's own `initialConfig`, a saved layout and the user's choice win over it. If you pass `density` today, your grids change to it.
  - `@gridwise/angular/headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions. They were exported as types only, so they couldn't be called.
  - Muted text in the default theme is easier to read on hovered and selected rows: it now meets WCAG AA (4.5:1) there. Comes with `@gridwise/core` 0.10.1.

## 1.9.0

### Minor Changes

- [#47](https://github.com/normanaranez/angular-gridwise/pull/47) [`4771dfe`](https://github.com/normanaranez/angular-gridwise/commit/4771dfeea574fa5fe4abf67099b0df5cad155bc2) Thanks [@normanaranez](https://github.com/normanaranez)! - Export options: `exportData` takes `columns` (in your order, hidden ones too), `csvDelimiter`, `csvDecimal` and `sheetName`, and `[exportDefaults]` sets options for every export, including the toolbar's and the cell menu's.

  Fixed:

  - On a server grid, exporting the selected rows after "select all" across pages now writes all of them, through `fetchAllForExport`. It wrote only the loaded ones. With row grouping or tree data it still writes the loaded ones.
  - That export leaves out rows `isRowSelectable` rejects.
  - Excel files show the time of dates that have one, instead of only the day. A `Date` made from a day in UTC, such as `new Date('2026-03-15')`, has a time in other time zones: use local midnight for plain days.

## 1.8.0

### Minor Changes

- [#45](https://github.com/normanaranez/angular-gridwise/pull/45) [`44bcd93`](https://github.com/normanaranez/angular-gridwise/commit/44bcd93b8f0e6a554cfb57d3e24c9ceb45f0d504) Thanks [@normanaranez](https://github.com/normanaranez)! - `[dateFilterPresets]` chooses which presets date filters offer. Six are new: `yesterday`, `last30Days`, `lastMonth`, `thisQuarter`, `thisYear` and `lastYear`. Without it, users see the same three as before. On a server grid, offer only the presets the server knows. Also, chips and the floating filter row no longer show an old date after a preset was picked from the menu, and a date typed in the floating row now replaces a preset.

## 1.7.1

### Patch Changes

- [#43](https://github.com/normanaranez/angular-gridwise/pull/43) [`d1a3942`](https://github.com/normanaranez/angular-gridwise/commit/d1a39420b439d02ef8f6d10d8247a4a784410b26) Thanks [@normanaranez](https://github.com/normanaranez)! - Chips for a filter with two conditions read correctly in Spanish ("u Hoy") and Arabic ("and" written together with the next word).

## 1.7.0

### Minor Changes

- [#41](https://github.com/normanaranez/angular-gridwise/pull/41) [`d42952c`](https://github.com/normanaranez/angular-gridwise/commit/d42952c28984256c5c38fdf4be15f13e35ef0cca) Thanks [@normanaranez](https://github.com/normanaranez)! - `[filterConditions]="2"` lets users filter a text, number or date column by two conditions joined by "and" or "or", such as "greater than 30 and less than 50". Off by default. Filters keep the extra conditions in `join` and `more`; a server has to handle them before you turn this on for a server grid. The filter popup also stays inside the window when its content grows.

### Patch Changes

- [#40](https://github.com/normanaranez/angular-gridwise/pull/40) [`5e5d42e`](https://github.com/normanaranez/angular-gridwise/commit/5e5d42e87be4a9ef0826eadf58d06084949a1d1b) Thanks [@normanaranez](https://github.com/normanaranez)! - Filter editors keep a condition chosen before its value. The menu used to show the chosen condition while the grid filtered by the default one ("Equals" for "Greater than"). Sections in the sidebar's Filters tab also stay open when you empty their value; they open when a filter arrives, and after that only you close them.

## 1.6.0

### Minor Changes

- [#37](https://github.com/normanaranez/angular-gridwise/pull/37) [`1f99142`](https://github.com/normanaranez/angular-gridwise/commit/1f991423c043f6c6679fa7885c7793a60156d4fc) Thanks [@normanaranez](https://github.com/normanaranez)! - `showSelectionSummary` shows the average, count, minimum, maximum and sum of the selected cells below the grid, as in Excel. It is off by default.

## 1.5.0

### Minor Changes

- [#35](https://github.com/normanaranez/angular-gridwise/pull/35) [`79b6dbd`](https://github.com/normanaranez/angular-gridwise/commit/79b6dbdddc76e256ad68c6a514d366e009fc26e8) Thanks [@normanaranez](https://github.com/normanaranez)! - Ready-made languages: import `de`, `fr`, `es`, `ja` or `ar` and pass it as `locale`. The screen-reader texts for dragging columns, which were always English, are now locale strings too.

  The pin menu in the columns sidebar has a maximum width, so long texts no longer squeeze out the column names.

## 1.4.0

### Minor Changes

- [#33](https://github.com/normanaranez/angular-gridwise/pull/33) [`3da49da`](https://github.com/normanaranez/angular-gridwise/commit/3da49da18964a199cdac1c18af4221a7f5db9d19) Thanks [@normanaranez](https://github.com/normanaranez)! - `fillHandle="series"` continues a series of numbers or dates when the fill handle is dragged: `2, 3` gives `4, 5`. `fillHandle` on its own still copies.

## 1.3.0

### Minor Changes

- [#31](https://github.com/normanaranez/angular-gridwise/pull/31) [`6d71704`](https://github.com/normanaranez/angular-gridwise/commit/6d71704888107b29f78916e15768af710d1165e0) Thanks [@normanaranez](https://github.com/normanaranez)! - - Searches ignore accents: "jose" finds "José" in the quick search, in set filters and in the column list. Column text filters still tell accents apart.
  - `min` and `max` aggregations find the earliest and latest date, from `Date` values and ISO date strings.
  - Fixed: copied and exported dates could be a day early in time zones east of UTC. In CSV, a date without a time is now written as `2026-03-15`.
  - Fixed: copying cells uses `meta.exportValue` when a column has one, as the docs say.
  - Fixed: an invalid date is copied and exported as a blank, and no longer makes the export fail.

## 1.2.0

### Minor Changes

- [#30](https://github.com/normanaranez/angular-gridwise/pull/30) [`1cabf14`](https://github.com/normanaranez/angular-gridwise/commit/1cabf14a983b86ada5f3e5a3fccb346604374291) Thanks [@normanaranez](https://github.com/normanaranez)! - Users can rename columns with `columnRenaming`: **Rename column** in the header menu, or `F2` on a header. The new title is saved with the layout (`config.columnLabels`) and used in menus, filters and exports, and the column's id doesn't change. Lock a column with `meta: { renamable: false }`, or rename from code with `grid.actions.renameColumn`.

### Patch Changes

- [#28](https://github.com/normanaranez/angular-gridwise/pull/28) [`a1e7f07`](https://github.com/normanaranez/angular-gridwise/commit/a1e7f0757454d0665d17107198ef2b706c6366a1) Thanks [@normanaranez](https://github.com/normanaranez)! - A layout change made less than 300 ms before the grid is destroyed is now saved. It used to be lost.

## 1.1.0

### Minor Changes

- [#26](https://github.com/normanaranez/angular-gridwise/pull/26) [`7bf5685`](https://github.com/normanaranez/angular-gridwise/commit/7bf568554672444df50f3f83c7b0c7da3ff63d60) Thanks [@normanaranez](https://github.com/normanaranez)! - New `width` input, next to `height`: a number in pixels or any CSS length. By default the grid fills its container even inside a flex row, where it used to shrink to its content (pass `width="auto"` for the old behaviour there). `height="100%"` now fills a container that has a height, without sizing `<gw-data-grid>` yourself; a class that sizes the element still wins. The grid's border now counts inside its size (`box-sizing: border-box`), so in an app without a CSS reset `[height]="480"` makes a grid exactly 480px tall (it was 482px).

### Patch Changes

- [#26](https://github.com/normanaranez/angular-gridwise/pull/26) [`7bf5685`](https://github.com/normanaranez/angular-gridwise/commit/7bf568554672444df50f3f83c7b0c7da3ff63d60) Thanks [@normanaranez](https://github.com/normanaranez)! - `fitColumns` grids no longer blink when their rows and columns both only just overflow. The grid now always keeps room for its vertical scrollbar while `fitColumns` is on, so the fitted widths don't change as the scrollbar comes and goes.

- [#26](https://github.com/normanaranez/angular-gridwise/pull/26) [`7bf5685`](https://github.com/normanaranez/angular-gridwise/commit/7bf568554672444df50f3f83c7b0c7da3ff63d60) Thanks [@normanaranez](https://github.com/normanaranez)! - `fitColumns` and "Size columns to fit" no longer show a horizontal scrollbar on high-DPI displays. At 150% scale (for example 4K on Windows) the grid's inner width is a fraction of a pixel, which `clientWidth` rounds, sometimes up, so the fitted columns were up to a pixel too wide. The fit now measures the true width.

## 1.0.2

### Patch Changes

- [#23](https://github.com/normanaranez/angular-gridwise/pull/23) [`2d8efb9`](https://github.com/normanaranez/angular-gridwise/commit/2d8efb902be7eed7504fa7d01489e1ac8653c36b) Thanks [@normanaranez](https://github.com/normanaranez)! - The README now lists `@gridwise/svelte` alongside the React and Vue packages in the GridWise family.

- [#25](https://github.com/normanaranez/angular-gridwise/pull/25) [`31ba3db`](https://github.com/normanaranez/angular-gridwise/commit/31ba3db25724397f902efc000a83a2a88521357c) Thanks [@normanaranez](https://github.com/normanaranez)! - The framework-independent logic now comes from `@gridwise/core`, a new dependency. The public API and behaviour are unchanged.

  Development warnings no longer appear in production browser builds.

## 1.0.1

### Patch Changes

- [#20](https://github.com/normanaranez/angular-gridwise/pull/20) [`23c5620`](https://github.com/normanaranez/angular-gridwise/commit/23c5620b0e710749d6247e5ef4af607e0a154748) Thanks [@normanaranez](https://github.com/normanaranez)! - Dragging a column header, a column in the sidebar or a group chip shows its label pill again. CDK's preview reset cleared the pill's background, padding and border, so only loose text moved over the grid. The header and sidebar pills now also sit where React's do: at the dragged item's top-left corner, following the pointer.

- [#20](https://github.com/normanaranez/angular-gridwise/pull/20) [`23c5620`](https://github.com/normanaranez/angular-gridwise/commit/23c5620b0e710749d6247e5ef4af607e0a154748) Thanks [@normanaranez](https://github.com/normanaranez)! - The README on npm now shows what the grid does: a live demo and a quick tour, the feature list, how it compares, screenshots, install and quick start, server data, the imperative API and theming.

## 1.0.0

### Major Changes

- [#17](https://github.com/normanaranez/angular-gridwise/pull/17) [`62c857b`](https://github.com/normanaranez/angular-gridwise/commit/62c857b1138795e5d8a6e3ced984cbd73dcd0db5) Thanks [@normanaranez](https://github.com/normanaranez)! - 1.0.0: the first stable version. Every feature, prop and test of `@gridwise/react` 4.6.1 is ported and proven (see `docs/FEATURE_PARITY.md`); from here on the public API follows semantic versioning, so breaking changes come only in a major version. The API has no breaking changes from 0.2.1. One behaviour change: a column header let go with the mouse outside its own run of siblings now moves to the nearest sibling, as in React, where it used to snap back.

### Patch Changes

- [#17](https://github.com/normanaranez/angular-gridwise/pull/17) [`62c857b`](https://github.com/normanaranez/angular-gridwise/commit/62c857b1138795e5d8a6e3ced984cbd73dcd0db5) Thanks [@normanaranez](https://github.com/normanaranez)! - Dragging a column header with the mouse now works across header rows and pinned regions, as in `@gridwise/react`: let go outside its own run of siblings, a column lands at the nearest column with the same parent (a top-level column can pass a column group, and dropping it on a pinned column pins it to that side, unless the column is `pinnable: false`). The checkbox, expand and drag columns and columns that can't move are never targets. Before, such a drop snapped back.

- [#17](https://github.com/normanaranez/angular-gridwise/pull/17) [`62c857b`](https://github.com/normanaranez/angular-gridwise/commit/62c857b1138795e5d8a6e3ced984cbd73dcd0db5) Thanks [@normanaranez](https://github.com/normanaranez)! - `ng add @gridwise/angular` now adds the peer dependency `@angular/cdk` (at `^<major>.0.0` of your app's `@angular/core`) when your app doesn't have it, and installs it. Yarn classic doesn't install peer dependencies, so the grid failed to build there.

## 0.2.1

### Patch Changes

- [#15](https://github.com/normanaranez/angular-gridwise/pull/15) [`f2ff3cc`](https://github.com/normanaranez/angular-gridwise/commit/f2ff3cc0c92fa531dba407e20874811be86f805d) Thanks [@normanaranez](https://github.com/normanaranez)! - Server rendering no longer reads a custom `storage` adapter or emits `configChange`: the stored layout and saved views load in the browser, as in `@gridwise/react`. Before, an adapter that fetched over HTTP or IndexedDB ran during SSR.

## 0.2.0

### Minor Changes

- [#8](https://github.com/normanaranez/angular-gridwise/pull/8) [`d47fe30`](https://github.com/normanaranez/angular-gridwise/commit/d47fe301c0a220e2c318cab0bf1690322335634c) Thanks [@normanaranez](https://github.com/normanaranez)! - Add `@gridwise/angular/angular-query`: `injectGridInfiniteQuery` loads the grid's server rows with TanStack Angular Query's `injectInfiniteQuery`, so pages are cached and shared like any other query. Bind `dataSource()` to the grid's `dataSource` input and `gridHandlers` to its `sortChange` and `filterChange` outputs. Add `ng add @gridwise/angular`, which adds the grid's stylesheet to your app's `angular.json` styles.

- [#5](https://github.com/normanaranez/angular-gridwise/pull/5) [`08d53cb`](https://github.com/normanaranez/angular-gridwise/commit/08d53cbab46dc99fc6fd114982e2fb44f9cd5922) Thanks [@normanaranez](https://github.com/normanaranez)! - Add the grid chrome: the toolbar (search, saved views, undo/redo, density, export, shortcuts), the header menu, column and floating filters with filter chips, the keyboard shortcuts dialog, the sidebar (columns, filters, row groups, views), keyboard navigation with the grid hotkeys, and column drag and drop in the header and the sidebar (pointer and keyboard). New: the `gwToolbar` template (`DataGridToolbar`).

- [#7](https://github.com/normanaranez/angular-gridwise/pull/7) [`de85e9a`](https://github.com/normanaranez/angular-gridwise/commit/de85e9a781951690fe5ca4363d1ae9566bf0ea1a) Thanks [@normanaranez](https://github.com/normanaranez)! - Add editing: cell editors (text, number, date, select, checkbox and custom editor components), row editing (`editMode="row"`), validation, async saves through `onCellEdit` / `onCellsEdit` with saving and error states, undo and redo (Mod+Z, the toolbar and the `undo`/`redo` methods), paste and clear (Delete, Backspace), the fill handle (`fillHandle`, Mod+D), and the cell menu (`cellContextMenu`, the ContextMenu key or Shift+F10). Also fixes four issues found in React: a nested grid with the same row ids no longer takes the outer grid's focus or drop targets, turning `rowDrag` off mid-drag releases the keys, a header dropped on the group panel is announced as "on the group-by panel", and a detail panel's row number counts pinned rows and earlier pages.

- [#6](https://github.com/normanaranez/angular-gridwise/pull/6) [`9439fd0`](https://github.com/normanaranez/angular-gridwise/commit/9439fd0d54876fd5f19f38dafddb603530e8f696) Thanks [@normanaranez](https://github.com/normanaranez)! - Add the row features: the pager (`pagination`, `pageSizeOptions`), pinned top and bottom rows, the group panel (drag headers in to group, reorder and remove chips by pointer or keyboard), master-detail panels (`renderDetail` or the new `gwDetail` template (`DataGridDetail`), `hasDetail`, `detailExpandMode`, `detailHeight`, and the `expandAll`, `collapseAll` and `setDetailExpanded` methods for panels), and row drag and drop by pointer and keyboard (`rowDrag`, `canDropRow`, `rowDrop`), including dropping inside tree rows.

- [#4](https://github.com/normanaranez/angular-gridwise/pull/4) [`55834f1`](https://github.com/normanaranez/angular-gridwise/commit/55834f1e11b6d2b0ea07adf20718c7f706162897) Thanks [@normanaranez](https://github.com/normanaranez)! - Add the `<gw-data-grid>` component: header, virtual body, row grouping with footer totals, the selection column, status bars, loading, empty and error states (`gwEmptyState`, `gwLoadingState`, `gwErrorState` templates), the `DataGridRef` methods on the component, and `DataGridThemeProvider` / `provideDataGridTheme`. Server rendering no longer starts `fetchPage` or `fetchGroups` requests or emits `scrollEnd`.

### Patch Changes

- [#10](https://github.com/normanaranez/angular-gridwise/pull/10) [`d07aff3`](https://github.com/normanaranez/angular-gridwise/commit/d07aff3b6f371579c82f6493d9fdbba975b46235) Thanks [@normanaranez](https://github.com/normanaranez)! - Keys typed right after typing opens a cell editor (fast typing, a barcode scanner) are no longer lost: they go into the editor's draft before it has rendered.
