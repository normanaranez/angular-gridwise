# Versioning & Upgrading

GridWise follows [semantic versioning](https://semver.org). `@gridwise/angular` is at 0.x: until 1.0, a minor release can change the API, and its changelog entry says so. From 1.0, only a major release (1.x → 2.0) breaks anything: a minor release adds features and a patch release fixes bugs.

## What counts as the public API

Anything the package exports: the `DataGrid` inputs, outputs and templates, its methods (`DataGridRef`), column `meta`, `GridConfig`, locale keys, CSS variables, `classNames` slots, the default shortcuts, and the headless `injectDataGrid` instance. Internal module paths and markup structure (beyond roles and ARIA) are not.

A minor release can add a locale key, which is a type error for a full translation typed as `GridLocale`. Build translations from the English one (`{ ...en, ...yours }`) or pass only the keys you change to `locale` (it accepts a partial), and new keys fall back to English.

## Saved configs

`GridConfig` carries a `schemaVersion`. When the grid reads an older config, from storage, a saved view, or an import, it upgrades it first, so stored layouts keep working across releases. Your own `configVersion` and `migrate` run after that, for changes to your columns.

The stored format is the same as `@gridwise/react`'s, so a layout saved by the React grid loads unchanged in the Angular one, and the other way round.

## Deprecations

A renamed input or value keeps working, marked `@deprecated` so your editor strikes it through, until the next major release. Each changelog entry lists what was renamed. `toolbarControls.sidebarToggle` is deprecated already, as in `@gridwise/react`.

## Coming from @gridwise/react

The Angular grid follows the React one release for release, with Angular's vocabulary:

| React | Angular |
| --- | --- |
| `<DataGrid … />` | `<gw-data-grid … />` |
| `onSortChange(sorting)` and other event props | `(sortChange)` and other outputs; several arguments arrive as one object |
| `ref.current.exportData(…)` | `viewChild(DataGrid)` or a template variable: `grid.exportData(…)` |
| render props (`renderDetail`, `toolbar`, `emptyState`…) | templates (`gwDetail`, `gwToolbar`, `gwEmptyState`…) or a `TemplateRef` input |
| `useDataGrid` | `injectDataGrid` |
| `useGridInfiniteQuery` (`/react-query`) | `injectGridInfiniteQuery` (`/angular-query`) |
| `<DataGridThemeProvider>` | `<gw-data-grid-theme>` or `provideDataGridTheme` |

Callbacks whose return value the grid uses stay inputs: `onCellEdit`, `onCellsEdit` and `onCellContextMenu`.
