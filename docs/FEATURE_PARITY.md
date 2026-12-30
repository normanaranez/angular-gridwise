# Feature parity: @gridwise/react → @gridwise/angular

Every public piece of `@gridwise/react` at [`c33b8fa`](https://github.com/normanaranez/react-gridwise/tree/c33b8faf7ba90ffa414a0ec07c02a350473ca8ee) (4.16.0) and its Angular counterpart. The pinned commit is the one in `scripts/core-drift.json`; moving it means re-running this inventory and the drift check. API mapping rules: spec §5.3 (`docs/superpowers/specs/2026-12-17-angular-port-design.md`). Intentional differences: `docs/DECISIONS.md`.

**Status:** ☐ todo · ◐ in progress · ☑ done + tested · ⚠ needs decision. A row is ☑ only when its Angular twin exists and its tests (same names, same assertions) pass.

**Phases:** 2 core (pure modules, verbatim) · 3 headless (`injectDataGrid`, `inject*`) · 4 UI (`DataGrid`, components, `./angular-query`, `ng add`) · 5 docs + e2e · 6 parity sign-off.

## Scope

| What | React | Angular |
| --- | --- | --- |
| Library source | 107 files, 14,353 lines | ☑ 111 files, 16,089 lines (`src`, `headless`, `angular-query`): the core drift-checked against React (`pnpm check:drift`), the components and `inject*` functions ported (Phases 2–4) |
| Entry points | 4 (`.`, `./headless`, `./react-query`, `./styles.css`) | ☑ 4 (`.`, `./headless`, `./angular-query`, `./styles.css`); plus the `ng add` schematic (4e) |
| Exports | 228 across the 3 JS entries | ☑ every runtime export, checked by `publicSurface.spec.ts` (React's names; `useDataGrid` → `injectDataGrid`; plus the Angular-only templates and `provideDataGridTheme`), and the 3 `./angular-query` exports (4e) |
| `DataGrid` props | 86 | ☑ every prop is an input or output, each proven by a test (the table below; `InputsSignOff.spec.ts` covers the 25 no React test proves, Phase 6) |
| `DataGridRef` members | 31 | ☑ all on the component (4a); `startEditing`'s editor renders since 4d |
| Locale keys (`GridLocale`) | 164 | ☑ copied verbatim; 163 of 164 used by the UI, `apply` is unused in React too (Phase 6 check) |
| Vitest files / `it`·`test` calls | 56 / 814 (812 tests at run time) | ☑ 56 of 56 twins (same names and counts, `patch` where Angular differs), plus Angular-only specs |
| Playwright specs / tests | 24 / 93 (+ visual baselines) | ☑ 24 of 24 specs; 93 of 93 tests pass (the group drag since the cross-list bridge, 2026-12-19); plus Angular-only specs |
| Docs examples | 62 | ☑ 62 of 62 (5a–5c; `GridSize` 2026-12-26) |
| Docs pages | 46 | ☑ 46 of 46 (5a–5c) |

## React after the pin

The pin moved from `ab7d19b` (4.6.1) to `e57b2a9` on 2026-12-26 (the user asked for every missing feature), with the ports of `133280f` (#66, `fitColumns` keeps the scrollbar's room), `d78d309` (#68, `width`) and `e57b2a9` (#70, fit to the true width).

It moved to `c33b8fa` (4.16.0) on 2026-12-30. Everything React added in between (#72 to #101) was ported as React released it: `@gridwise/core`, column renaming, local dates and accent-free search, the fill series, ready-made languages, the selection summary, two-condition filters, date presets, export options and the fixes of #76, #87, #90, #99 and #100. Nothing is left to port.

The counts under "Scope" are those of the first pin.

## Findings in React

Anything in React that looks like a bug is listed here and asked about, never silently fixed or copied (CLAUDE.md rule 9).

| Where | What | Status |
| --- | --- | --- |
| `src/core/warnOnce.ts` `isDev()` | Reads `globalThis.process?.env.NODE_ENV`. Bundlers replace `process.env.NODE_ENV`, not a `globalThis.process` access, so in browser builds without a `process` global (the Angular CLI, plain Vite) `isDev()` is always true and development warnings (e.g. config.ts's newer-`schemaVersion` warning) log in production | ✅ fixed for every package in `@gridwise/core` 0.1.1 (2026-12-26) |
| `src/features/detail/DetailRow.tsx` `aria-label` | The panel is named `detailPanel(headerRowCount + index + 1)`, but `Row`'s `aria-rowindex` also counts `pinnedTopRows` and the rows of earlier pages (`pageOffset`). With pinned top rows or on page 2+, "Details for row N" names a different number than the row a screen reader announces | ✅ fixed in Angular (approved 2026-12-19) and in the other grids (2026-12-26); `tests/components/MasterDetail.spec.ts` |
| `src/DataGrid.tsx` `focusCell`, the focus effect, row drag `refocus`; `src/features/rowDrag/useRowDrag.ts` `targetAt` | Rows are found with `scrollRef.querySelector('[data-row-id="…"] …')` / `closest('[data-row-id]')`. A grid nested in a detail panel sits inside the outer scroll element, so when its row ids overlap the outer grid's (two tables with ids 1, 2, 3), the outer grid's keyboard focus, row-drag refocus and pointer drop targets land on the inner grid's rows (ArrowDown from outer row 1 focuses the inner row 2) | ✅ fixed in Angular (approved 2026-12-19) and in the other grids (2026-12-26); `tests/components/MasterDetail.spec.ts` and `RowDrag.spec.ts` |
| `src/features/rowDrag/useRowDrag.ts` | Turning `rowDrag` off while a row is lifted by keyboard keeps the window key handler: every key is swallowed until Tab, Escape or a click | ✅ fixed in Angular (approved 2026-12-19) and in the other grids (2026-12-26); `tests/components/RowDrag.spec.ts` |
| `src/features/dnd/HeaderDndContext.tsx` announcements | A header dropped on the group panel announces `Dropped column X at __group_panel__.`: `getLabel` falls back to the panel's id | ✅ fixed in Angular (approved 2026-12-19) and in the other grids (2026-12-26): `Dropped column X on the group-by panel.`; `tests/components/GroupPanel.spec.ts` |
| `src/features/persistence/useGridConfig.ts` `persist` | The storage write is debounced (300 ms) with react-pacer's default unmount behaviour, which **cancels** a pending call: a layout change made in the last 300 ms before the grid unmounts is never stored. angular-pacer cancels the same way | ✅ fixed in all four grids (approved 2026-12-26): the pending write is flushed on unmount; `useGridConfig.spec.ts` |
- Docs: `InstallTabs` re-reads `localStorage` on its own change event, so with storage blocked a click on pnpm, yarn or bun snaps back to npm. ✅ fixed in Angular (pre-approved): the event carries the choice; `install-tabs.spec.ts` ("falls back to npm when localStorage throws").
- Docs: `DocLayout`'s `Toc` reads the page's headings one frame after navigation, before a lazily loaded page has rendered, so pages such as Theming show no table of contents on load. Angular's TOC follows the rendered headings (`PageHeadings`); the visual baselines differ by the TOC's 224 px.
- Docs: an example card's heading id is its title's slug, so it equals the page's h1 id when they match (Pagination, Filtering, Export, Resizing, Pinning, Alignment); the table of contents entry then scrolls to the top. Kept as React (`LiveExample` + rehype-slug), found in the 5a review.

## Exports

### `@gridwise/react` → `@gridwise/angular`

| React | Kind | Defined in | Angular | Phase | Status |
| --- | --- | --- | --- | --- | --- |
| `AggregationKind` | type | `src/types.ts` | `AggregationKind` | 2 | ☑ done |
| `aggregations` | value | `src/features/grouping/aggregations.ts` | `aggregations` | 2 | ☑ done |
| `Align` | type | `src/types.ts` | `Align` | 2 | ☑ done |
| `AlignmentConfig` | type | `src/types.ts` | `AlignmentConfig` | 2 | ☑ done |
| `antdTheme` | value | `src/theme/presets/antd.ts` | `antdTheme` | 2 | ☑ done |
| `BivariantFn` | type | `src/types.ts` | `BivariantFn` | 2 | ☑ done |
| `bootstrapTheme` | value | `src/theme/presets/bootstrap.ts` | `bootstrapTheme` | 2 | ☑ done |
| `CellEditorProps` | type | `src/types.ts` | `CellEditorProps` | 2 | ☑ done |
| `CellEditParams` | type | `src/types.ts` | `CellEditParams` | 2 | ☑ done |
| `CellEventParams` | type | `src/types.ts` | `CellEventParams` | 2 | ☑ done |
| `chakraTheme` | value | `src/theme/presets/chakra.ts` | `chakraTheme` | 2 | ☑ done |
| `ClassNameSlot` | type | `src/types.ts` | `ClassNameSlot` | 2 | ☑ done |
| `ColorMode` | type | `src/types.ts` | `ColorMode` | 2 | ☑ done |
| `ColumnFilterValue` | type | `src/features/filter/filterFns.ts` | `ColumnFilterValue` | 2 | ☑ done |
| `ColumnInfo` | type | `src/core/columns.ts` | `ColumnInfo` | 3 | ☑ done (re-exported by `publicTypes`) |
| `ColumnNode` | type | `src/core/columnTree.ts` | `ColumnNode` | 3 | ☑ done (re-exported by `publicTypes`) |
| `CONFIG_VERSION` | value | `src/features/persistence/config.ts` | `CONFIG_VERSION` | 2 | ☑ done |
| `ConfigChangeMeta` | type | `src/types.ts` | `ConfigChangeMeta` | 2 | ☑ done |
| `configsEqual` | value | `src/features/persistence/config.ts` | `configsEqual` | 2 | ☑ done |
| `ContextMenuItem` | type | `src/types.ts` | `ContextMenuItem` | 2 | ☑ done |
| `ContextMenuParams` | type | `src/types.ts` | `ContextMenuParams` | 2 | ☑ done |
| `DataGrid` | component | `src/DataGrid.tsx` | `DataGrid` (`gw-data-grid`) | 4a | ☑ shell, body, grouping, selection column, status bars (4a), keyboard, hotkeys, header menu, filters, toolbar, shortcuts dialog, sidebar and column drag (4b) render; group panel, pager, pinned rows, detail panels and row drag (4c) render; cell and row editing, undo, paste and clear, the fill handle and the cell menu (4d) work |
| `DataGridInstance` | type | `src/core/useDataGrid.ts` | `DataGridInstance` | 3 | ☑ done (re-exported by `publicTypes`) |
| `DataGridProps` | type | `src/types.ts` | `DataGridProps` | 2 | ☑ done |
| `DataGridRef` | type | `src/types.ts` | `DataGridRef` | 2 | ☑ done |
| `DataGridThemeProvider` | component | `src/theme/ThemeProvider.tsx` | `DataGridThemeProvider` (`gw-data-grid-theme`) and `provideDataGridTheme` | 4a | ☑ done |
| `DataQuery` | type | `src/features/infinite/useInfiniteRows.ts` | `DataQuery` | 3 | ☑ done (re-exported by `publicTypes`) |
| `DataState` | type | `src/core/useDataGrid.ts` | `DataState` | 3 | ☑ done (re-exported by `publicTypes`) |
| `DateFilterValue` | type | `src/features/filter/filterFns.ts` | `DateFilterValue` | 2 | ☑ done |
| `defaultDensity` | value | `src/theme/tokens.ts` | `defaultDensity` | 2 | ☑ done |
| `defaultHotkeys` | value | `src/features/hotkeys/useGridHotkeys.ts` | `defaultHotkeys` | 2 | ☑ done |
| `defaultTheme` | value | `src/theme/presets/default.ts` | `defaultTheme` | 2 | ☑ done |
| `Density` | type | `src/types.ts` | `Density` | 2 | ☑ done |
| `DensityTokens` | type | `src/theme/tokens.ts` | `DensityTokens` | 2 | ☑ done |
| `EditMove` | type | `src/types.ts` | `EditMove` | 2 | ☑ done |
| `en` | value | `src/features/i18n/locales/en.ts` | `en` | 2 | ☑ done |
| `de`, `fr`, `es`, `ja`, `ar` | value | `@gridwise/core` | same names | 2 | ☑ done (`Locales.spec.ts`) |
| `ExportCellValue` | type | `src/types.ts` | `ExportCellValue` | 2 | ☑ done |
| `ExportFormat` | type | `src/types.ts` | `ExportFormat` | 2 | ☑ done |
| `ExportOptions` | type | `src/types.ts` | `ExportOptions` | 2 | ☑ done |
| `ExportScope` | type | `src/types.ts` | `ExportScope` | 2 | ☑ done |
| `ExternalDataSource` | type | `src/types.ts` | `ExternalDataSource` | 2 | ☑ done |
| `FetchAllParams` | type | `src/types.ts` | `FetchAllParams` | 2 | ☑ done |
| `FetchGroups` | type | `src/types.ts` | `FetchGroups` | 2 | ☑ done |
| `FetchGroupsParams` | type | `src/types.ts` | `FetchGroupsParams` | 2 | ☑ done |
| `FetchGroupsResult` | type | `src/types.ts` | `FetchGroupsResult` | 2 | ☑ done |
| `FetchPage` | type | `src/types.ts` | `FetchPage` | 2 | ☑ done |
| `FetchPageParams` | type | `src/types.ts` | `FetchPageParams` | 2 | ☑ done |
| `FetchPageResult` | type | `src/types.ts` | `FetchPageResult` | 2 | ☑ done |
| `FilterItem` | type | `src/types.ts` | `FilterItem` | 2 | ☑ done |
| `FilterType` | type | `src/types.ts` | `FilterType` | 2 | ☑ done |
| `GridActions` | type | `src/core/useDataGrid.ts` | `GridActions` | 3 | ☑ done (re-exported by `publicTypes`) |
| `GridCell` | type | `src/types.ts` | `GridCell` | 2 | ☑ done |
| `GridColumn` | type | `src/types.ts` | `GridColumn` | 2 | ☑ done |
| `GridColumnDef` | type | `src/types.ts` | `GridColumnDef` | 2 | ☑ done |
| `GridColumnMeta` | type | `src/types.ts` | `GridColumnMeta` | 2 | ☑ done |
| `GridConfig` | type | `src/types.ts` | `GridConfig` | 2 | ☑ done |
| `GridConfigApi` | type | `src/features/persistence/useGridConfig.ts` | `GridConfigApi` | 3 | ☑ done (re-exported by `publicTypes`) |
| `GridConfigInput` | type | `src/types.ts` | `GridConfigInput` | 2 | ☑ done |
| `GridEditingApi` | type | `src/types.ts` | `GridEditingApi` | 2 | ☑ done |
| `GridFeatures` | type | `src/core/features.ts` | `GridFeatures` | 2 | ☑ done |
| `GridHeader` | type | `src/types.ts` | `GridHeader` | 2 | ☑ done |
| `GridHistory` | type | `src/types.ts` | `GridHistory` | 2 | ☑ done |
| `GridHotkeyAction` | type | `src/types.ts` | `GridHotkeyAction` | 2 | ☑ done |
| `GridLocale` | type | `src/features/i18n/locales/en.ts` | `GridLocale` | 2 | ☑ done |
| `GridPaginationApi` | type | `src/types.ts` | `GridPaginationApi` | 2 | ☑ done |
| `GridRow` | type | `src/types.ts` | `GridRow` | 2 | ☑ done |
| `GridTheme` | type | `src/theme/tokens.ts` | `GridTheme` | 2 | ☑ done |
| `GridTokens` | type | `src/theme/tokens.ts` | `GridTokens` | 2 | ☑ done |
| `GridView` | type | `src/types.ts` | `GridView` | 2 | ☑ done |
| `GroupResult` | type | `src/types.ts` | `GroupResult` | 2 | ☑ done |
| `HotkeysOptions` | type | `src/types.ts` | `HotkeysOptions` | 2 | ☑ done |
| `InfiniteStatus` | type | `src/features/infinite/useInfiniteRows.ts` | `InfiniteStatus` | 3 | ☑ done (re-exported by `publicTypes`) |
| `localStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `localStorageAdapter` | 2 | ☑ done |
| `matchFilter` | value | `src/features/filter/filterFns.ts` | `matchFilter` | 2 | ☑ done |
| `materialTheme` | value | `src/theme/presets/material.ts` | `materialTheme` | 2 | ☑ done |
| `memoryStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `memoryStorageAdapter` | 2 | ☑ done |
| `mergeLocale` | value | `src/features/i18n/LocaleProvider.tsx` | `mergeLocale` | 4 | ☑ done |
| `MigrateFn` | type | `src/features/persistence/config.ts` | `MigrateFn` | 3 | ☑ done (re-exported by `publicTypes`) |
| `noopStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `noopStorageAdapter` | 2 | ☑ done |
| `NumberFilterValue` | type | `src/features/filter/filterFns.ts` | `NumberFilterValue` | 2 | ☑ done |
| `PaginationState` | type | `src/types.ts` | `PaginationState` | 2 | ☑ done |
| `PinSide` | type | `src/types.ts` | `PinSide` | 2 | ☑ done |
| `RowDropEvent` | type | `src/types.ts` | `RowDropEvent` | 2 | ☑ done |
| `RowSelectionApi` | type | `src/features/selection/useRowSelection.ts` | `RowSelectionApi` | 3 | ☑ done (re-exported by `publicTypes`) |
| `SelectionMode` | type | `src/types.ts` | `SelectionMode` | 2 | ☑ done |
| `SelectionState` | type | `src/types.ts` | `SelectionState` | 2 | ☑ done |
| `ServerGroupsApi` | type | `src/publicTypes.ts` | `ServerGroupsApi` | 3 | ☑ done (re-exported by `publicTypes`) |
| `ServerNode` | type | `src/features/grouping/serverGroups.ts` | `ServerNode` | 3 | ☑ done (re-exported by `publicTypes`) |
| `sessionStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `sessionStorageAdapter` | 2 | ☑ done |
| `SetFilterValue` | type | `src/features/filter/filterFns.ts` | `SetFilterValue` | 2 | ☑ done |
| `shadcnTheme` | value | `src/theme/presets/shadcn.ts` | `shadcnTheme` | 2 | ☑ done |
| `ShortcutLabel` | type | `src/features/i18n/locales/en.ts` | `ShortcutLabel` | 2 | ☑ done |
| `SidebarOptions` | type | `src/types.ts` | `SidebarOptions` | 2 | ☑ done |
| `SidebarTab` | type | `src/types.ts` | `SidebarTab` | 2 | ☑ done |
| `SortItem` | type | `src/types.ts` | `SortItem` | 2 | ☑ done |
| `StorageAdapter` | type | `src/types.ts` | `StorageAdapter` | 2 | ☑ done |
| `TextFilterValue` | type | `src/features/filter/filterFns.ts` | `TextFilterValue` | 2 | ☑ done |
| `ThemeInput` | type | `src/theme/tokens.ts` | `ThemeInput` | 2 | ☑ done |
| `ThemeName` | type | `src/theme/presets/index.ts` | `ThemeName` | 2 | ☑ done |
| `ThemeOverrides` | type | `src/theme/tokens.ts` | `ThemeOverrides` | 2 | ☑ done |
| `themes` | value | `src/theme/presets/index.ts` | `themes` | 2 | ☑ done |
| `ToolbarControls` | type | `src/types.ts` | `ToolbarControls` | 2 | ☑ done |
| `TREE_COLUMN_ID` | value | `src/features/tree/treeData.ts` | `TREE_COLUMN_ID` | 2 | ☑ exported; covered by the `publicSurface.spec.ts` twin, as in React |
| `TreeDataCommonOptions` | type | `src/types.ts` | `TreeDataCommonOptions` | 2 | ☑ done |
| `TreeDataOptions` | type | `src/types.ts` | `TreeDataOptions` | 2 | ☑ done |
| `TreeState` | type | `src/features/tree/useTreeData.ts` | `TreeState` | 3 | ☑ done (re-exported by `publicTypes`) |
| `UpdateOptions` | type | `src/features/persistence/useGridConfig.ts` | `UpdateOptions` | 3 | ☑ done (re-exported by `publicTypes`) |
| `useDataGrid` | hook | `src/core/useDataGrid.ts` | `injectDataGrid` | 3 | ☑ done (`injectDataGrid(() => options)`; instance members are getters over signals) |
| `UseDataGridOptions` | type | `src/core/useDataGrid.ts` | `InjectDataGridOptions` | 3 | ☑ done (re-exported by `publicTypes`) |
| `ViewsApi` | type | `src/features/persistence/views.ts` | `ViewsApi` | 3 | ☑ done (re-exported by `publicTypes`) |
| `ViewsState` | type | `src/types.ts` | `ViewsState` | 2 | ☑ done |

### `@gridwise/react/headless` → `@gridwise/angular/headless`

| React | Kind | Defined in | Angular | Phase | Status |
| --- | --- | --- | --- | --- | --- |
| `AggregationKind` | type | `src/types.ts` | `AggregationKind` | 2 | ☑ done |
| `Align` | type | `src/types.ts` | `Align` | 2 | ☑ done |
| `AlignmentConfig` | type | `src/types.ts` | `AlignmentConfig` | 2 | ☑ done |
| `BivariantFn` | type | `src/types.ts` | `BivariantFn` | 2 | ☑ done |
| `CellEditorProps` | type | `src/types.ts` | `CellEditorProps` | 2 | ☑ done |
| `CellEditParams` | type | `src/types.ts` | `CellEditParams` | 2 | ☑ done |
| `CellEventParams` | type | `src/types.ts` | `CellEventParams` | 2 | ☑ done |
| `ClassNameSlot` | type | `src/types.ts` | `ClassNameSlot` | 2 | ☑ done |
| `ColorMode` | type | `src/types.ts` | `ColorMode` | 2 | ☑ done |
| `ColumnFilterValue` | type | `src/features/filter/filterFns.ts` | `ColumnFilterValue` | 2 | ☑ done |
| `ColumnInfo` | type | `src/core/columns.ts` | `ColumnInfo` | 3 | ☑ done (re-exported by `publicTypes`) |
| `ColumnNode` | type | `src/core/columnTree.ts` | `ColumnNode` | 3 | ☑ done (re-exported by `publicTypes`) |
| `CONFIG_VERSION` | value | `src/features/persistence/config.ts` | `CONFIG_VERSION` | 2 | ☑ done |
| `ConfigChangeMeta` | type | `src/types.ts` | `ConfigChangeMeta` | 2 | ☑ done |
| `configsEqual` | value | `src/features/persistence/config.ts` | `configsEqual` | 2 | ☑ done |
| `ContextMenuItem` | type | `src/types.ts` | `ContextMenuItem` | 2 | ☑ done |
| `ContextMenuParams` | type | `src/types.ts` | `ContextMenuParams` | 2 | ☑ done |
| `countSelected` | value | `src/features/selection/useRowSelection.ts` | `countSelected` | 2 | ☑ done |
| `DataGridInstance` | type | `src/core/useDataGrid.ts` | `DataGridInstance` | 3 | ☑ done (re-exported by `publicTypes`) |
| `DataGridProps` | type | `src/types.ts` | `DataGridProps` | 2 | ☑ done |
| `DataGridRef` | type | `src/types.ts` | `DataGridRef` | 2 | ☑ done |
| `DataQuery` | type | `src/features/infinite/useInfiniteRows.ts` | `DataQuery` | 3 | ☑ done (re-exported by `publicTypes`) |
| `DataState` | type | `src/core/useDataGrid.ts` | `DataState` | 3 | ☑ done (re-exported by `publicTypes`) |
| `DateFilterOp` | type | `src/features/filter/filterFns.ts` | `DateFilterOp` | 2 | ☑ done |
| `DateFilterValue` | type | `src/features/filter/filterFns.ts` | `DateFilterValue` | 2 | ☑ done |
| `Density` | type | `src/types.ts` | `Density` | 2 | ☑ done |
| `EditMove` | type | `src/types.ts` | `EditMove` | 2 | ☑ done |
| `en` | value | `src/features/i18n/locales/en.ts` | `en` | 2 | ☑ done |
| `de`, `fr`, `es`, `ja`, `ar` | value | `@gridwise/core` | same names | 2 | ☑ done (`Locales.spec.ts`) |
| `ExportCellValue` | type | `src/types.ts` | `ExportCellValue` | 2 | ☑ done |
| `ExportFormat` | type | `src/types.ts` | `ExportFormat` | 2 | ☑ done |
| `ExportOptions` | type | `src/types.ts` | `ExportOptions` | 2 | ☑ done |
| `ExportScope` | type | `src/types.ts` | `ExportScope` | 2 | ☑ done |
| `ExternalDataSource` | type | `src/types.ts` | `ExternalDataSource` | 2 | ☑ done |
| `FetchAllParams` | type | `src/types.ts` | `FetchAllParams` | 2 | ☑ done |
| `FetchGroups` | type | `src/types.ts` | `FetchGroups` | 2 | ☑ done |
| `FetchGroupsParams` | type | `src/types.ts` | `FetchGroupsParams` | 2 | ☑ done |
| `FetchGroupsResult` | type | `src/types.ts` | `FetchGroupsResult` | 2 | ☑ done |
| `FetchPage` | type | `src/types.ts` | `FetchPage` | 2 | ☑ done |
| `FetchPageParams` | type | `src/types.ts` | `FetchPageParams` | 2 | ☑ done |
| `FetchPageResult` | type | `src/types.ts` | `FetchPageResult` | 2 | ☑ done |
| `FilterItem` | type | `src/types.ts` | `FilterItem` | 2 | ☑ done |
| `FilterType` | type | `src/types.ts` | `FilterType` | 2 | ☑ done |
| `GridActions` | type | `src/core/useDataGrid.ts` | `GridActions` | 3 | ☑ done (re-exported by `publicTypes`) |
| `GridCell` | type | `src/types.ts` | `GridCell` | 2 | ☑ done |
| `GridColumn` | type | `src/types.ts` | `GridColumn` | 2 | ☑ done |
| `GridColumnDef` | type | `src/types.ts` | `GridColumnDef` | 2 | ☑ done |
| `GridColumnMeta` | type | `src/types.ts` | `GridColumnMeta` | 2 | ☑ done |
| `GridConfig` | type | `src/types.ts` | `GridConfig` | 2 | ☑ done |
| `GridConfigApi` | type | `src/features/persistence/useGridConfig.ts` | `GridConfigApi` | 3 | ☑ done (re-exported by `publicTypes`) |
| `GridConfigInput` | type | `src/types.ts` | `GridConfigInput` | 2 | ☑ done |
| `GridEditingApi` | type | `src/types.ts` | `GridEditingApi` | 2 | ☑ done |
| `GridFeatures` | type | `src/core/features.ts` | `GridFeatures` | 2 | ☑ done |
| `GridHeader` | type | `src/types.ts` | `GridHeader` | 2 | ☑ done |
| `GridHistory` | type | `src/types.ts` | `GridHistory` | 2 | ☑ done |
| `GridHotkeyAction` | type | `src/types.ts` | `GridHotkeyAction` | 2 | ☑ done |
| `GridLocale` | type | `src/features/i18n/locales/en.ts` | `GridLocale` | 2 | ☑ done |
| `GridPaginationApi` | type | `src/types.ts` | `GridPaginationApi` | 2 | ☑ done |
| `GridRow` | type | `src/types.ts` | `GridRow` | 2 | ☑ done |
| `GridTheme` | type | `src/theme/tokens.ts` | `GridTheme` | 2 | ☑ done |
| `GridView` | type | `src/types.ts` | `GridView` | 2 | ☑ done |
| `GroupResult` | type | `src/types.ts` | `GroupResult` | 2 | ☑ done |
| `HotkeysOptions` | type | `src/types.ts` | `HotkeysOptions` | 2 | ☑ done |
| `InfiniteStatus` | type | `src/features/infinite/useInfiniteRows.ts` | `InfiniteStatus` | 3 | ☑ done (re-exported by `publicTypes`) |
| `isColumnFilterValue` | value | `src/features/filter/filterFns.ts` | `isColumnFilterValue` | 2 | ☑ done |
| `isFilterEmpty` | value | `src/features/filter/filterFns.ts` | `isFilterEmpty` | 2 | ☑ done |
| `isRowSelected` | value | `src/features/selection/useRowSelection.ts` | `isRowSelected` | 2 | ☑ done |
| `localStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `localStorageAdapter` | 2 | ☑ done |
| `matchDate` | value | `src/features/filter/filterFns.ts` | `matchDate` | 2 | ☑ done |
| `matchFilter` | value | `src/features/filter/filterFns.ts` | `matchFilter` | 2 | ☑ done |
| `matchGlobal` | value | `src/features/filter/filterFns.ts` | `matchGlobal` | 2 | ☑ done |
| `matchNumber` | value | `src/features/filter/filterFns.ts` | `matchNumber` | 2 | ☑ done |
| `matchSet` | value | `src/features/filter/filterFns.ts` | `matchSet` | 2 | ☑ done |
| `matchText` | value | `src/features/filter/filterFns.ts` | `matchText` | 2 | ☑ done |
| `memoryStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `memoryStorageAdapter` | 2 | ☑ done |
| `MigrateFn` | type | `src/features/persistence/config.ts` | `MigrateFn` | 3 | ☑ done (re-exported by `publicTypes`) |
| `noopStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `noopStorageAdapter` | 2 | ☑ done |
| `NumberFilterOp` | type | `src/features/filter/filterFns.ts` | `NumberFilterOp` | 2 | ☑ done |
| `NumberFilterValue` | type | `src/features/filter/filterFns.ts` | `NumberFilterValue` | 2 | ☑ done |
| `PaginationState` | type | `src/types.ts` | `PaginationState` | 2 | ☑ done |
| `parseTsv` | value | `src/features/range/clipboard.ts` | `parseTsv` | 2 | ☑ done |
| `PinSide` | type | `src/types.ts` | `PinSide` | 2 | ☑ done |
| `RowDropEvent` | type | `src/types.ts` | `RowDropEvent` | 2 | ☑ done |
| `RowSelectionApi` | type | `src/features/selection/useRowSelection.ts` | `RowSelectionApi` | 3 | ☑ done (re-exported by `publicTypes`) |
| `selectAllAcrossPages` | value | `src/features/selection/useRowSelection.ts` | `selectAllAcrossPages` | 2 | ☑ done |
| `SelectionMode` | type | `src/types.ts` | `SelectionMode` | 2 | ☑ done |
| `SelectionState` | type | `src/types.ts` | `SelectionState` | 2 | ☑ done |
| `ServerGroupsApi` | type | `src/publicTypes.ts` | `ServerGroupsApi` | 3 | ☑ done (re-exported by `publicTypes`) |
| `ServerNode` | type | `src/features/grouping/serverGroups.ts` | `ServerNode` | 3 | ☑ done (re-exported by `publicTypes`) |
| `sessionStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `sessionStorageAdapter` | 2 | ☑ done |
| `SetFilterValue` | type | `src/features/filter/filterFns.ts` | `SetFilterValue` | 2 | ☑ done |
| `setRowsSelected` | value | `src/features/selection/useRowSelection.ts` | `setRowsSelected` | 2 | ☑ done |
| `ShortcutLabel` | type | `src/features/i18n/locales/en.ts` | `ShortcutLabel` | 2 | ☑ done |
| `SidebarOptions` | type | `src/types.ts` | `SidebarOptions` | 2 | ☑ done |
| `SidebarTab` | type | `src/types.ts` | `SidebarTab` | 2 | ☑ done |
| `SortItem` | type | `src/types.ts` | `SortItem` | 2 | ☑ done |
| `StorageAdapter` | type | `src/types.ts` | `StorageAdapter` | 2 | ☑ done |
| `TextFilterOp` | type | `src/features/filter/filterFns.ts` | `TextFilterOp` | 2 | ☑ done |
| `TextFilterValue` | type | `src/features/filter/filterFns.ts` | `TextFilterValue` | 2 | ☑ done |
| `ThemeInput` | type | `src/theme/tokens.ts` | `ThemeInput` | 2 | ☑ done |
| `toCsv` | value | `src/features/export/exportCsv.ts` | `toCsv` | 2 | ☑ done |
| `toDayKey` | value | `src/features/filter/filterFns.ts` | `toDayKey` | 2 | ☑ done |
| `toggleRow` | value | `src/features/selection/useRowSelection.ts` | `toggleRow` | 2 | ☑ done |
| `ToolbarControls` | type | `src/types.ts` | `ToolbarControls` | 2 | ☑ done |
| `toText` | value | `src/features/filter/filterFns.ts` | `toText` | 2 | ☑ exported; no React test names it, exercised through `matchFilter` in `filterFns.spec.ts` |
| `toTsv` | value | `src/features/range/clipboard.ts` | `toTsv` | 2 | ☑ done |
| `TREE_COLUMN_ID` | value | `src/features/tree/treeData.ts` | `TREE_COLUMN_ID` | 2 | ☑ exported; covered by the `publicSurface.spec.ts` twin, as in React |
| `TreeDataCommonOptions` | type | `src/types.ts` | `TreeDataCommonOptions` | 2 | ☑ done |
| `TreeDataOptions` | type | `src/types.ts` | `TreeDataOptions` | 2 | ☑ done |
| `TreeState` | type | `src/features/tree/useTreeData.ts` | `TreeState` | 3 | ☑ done (re-exported by `publicTypes`) |
| `UpdateOptions` | type | `src/features/persistence/useGridConfig.ts` | `UpdateOptions` | 3 | ☑ done (re-exported by `publicTypes`) |
| `useDataGrid` | hook | `src/core/useDataGrid.ts` | `injectDataGrid` | 3 | ☑ done (`injectDataGrid(() => options)`; instance members are getters over signals) |
| `UseDataGridOptions` | type | `src/core/useDataGrid.ts` | `InjectDataGridOptions` | 3 | ☑ done (re-exported by `publicTypes`) |
| `ViewsApi` | type | `src/features/persistence/views.ts` | `ViewsApi` | 3 | ☑ done (re-exported by `publicTypes`) |
| `ViewsState` | type | `src/types.ts` | `ViewsState` | 2 | ☑ done |

### `@gridwise/react/react-query` → `@gridwise/angular/angular-query`

| React | Kind | Defined in | Angular | Phase | Status |
| --- | --- | --- | --- | --- | --- |
| `GridInfiniteQuery` | type | `src/reactQuery.ts` | `GridInfiniteQuery` | 4e | ☑ done: `dataSource` is a `Signal`; `gridProps` became `gridHandlers` (`sortChange`, `filterChange`) for the outputs |
| `useGridInfiniteQuery` | hook | `src/reactQuery.ts` | `injectGridInfiniteQuery` | 4e | ☑ done: takes an options function (TanStack Angular's convention) and an optional `injector` |
| `UseGridInfiniteQueryOptions` | type | `src/reactQuery.ts` | `InjectGridInfiniteQueryOptions` | 4e | ☑ done |
| — (Angular only) | schematic | — | `ng add @gridwise/angular [--project]` (`schematics/ng-add`) | 4e | ☑ done: adds `@gridwise/angular/styles.css` to the app's build (and test, when it lists styles) styles; `tests/schematics/ngAdd.test.ts` |

## `DataGrid` props → inputs, outputs and templates

All Phase 4. React's names and defaults are kept; notification callbacks become outputs without `on`.

| Prop | Angular | Status |
| --- | --- | --- |
| `columns` (required) | `input.required` `columns` | ☑ done (DataGridShell.spec.ts, every twin) |
| `data` | input `data` | ☑ done (every twin) |
| `fetchPage` | function input `fetchPage` | ☑ done (InfiniteCursor, ServerGrouping, MasterDetail specs) |
| `dataSource` | input `dataSource` | ☑ done (ApiRenames, AngularQueryAdapter specs) |
| `fetchAllForExport` | function input `fetchAllForExport` | ☑ done (InputsSignOff.spec.ts) |
| `getFilterOptions` | function input `getFilterOptions` | ☑ done (4b) |
| `pageSize` | input `pageSize` | ☑ done (Pagination.spec.ts) |
| `pagination` | input `pagination` | ☑ done (4c) |
| `pageSizeOptions` | input `pageSizeOptions` | ☑ done (4c) |
| `onPaginationChange` | output `paginationChange` | ☑ done (4c) |
| `pinnedTopRows` | input `pinnedTopRows` | ☑ done (4c) |
| `pinnedBottomRows` | input `pinnedBottomRows` | ☑ done (4c) |
| `cellContextMenu` | input `cellContextMenu` | ☑ done (4d) |
| `rowDrag` | input `rowDrag` | ☑ done (4c) |
| `onRowDrop` | output `rowDrop` | ☑ done (4c) |
| `canDropRow` | function input `canDropRow` | ☑ done (4c) |
| `fillHandle` | input `fillHandle` | ☑ done (4d) |
| `loadMoreThreshold` | input `loadMoreThreshold` | ☑ done (ApiRenames, ServerGrouping specs) |
| `getRowId` (required) | `input.required` `getRowId` | ☑ done (every twin) |
| `manualSorting` | input `manualSorting` | ☑ done (InputsSignOff.spec.ts) |
| `manualFiltering` | input `manualFiltering` | ☑ done (InputsSignOff.spec.ts) |
| `rowHeight` | input `rowHeight` | ☑ done (InputsSignOff.spec.ts) |
| `dynamicRowHeight` | input `dynamicRowHeight` | ☑ done (InputsSignOff.spec.ts) |
| `overscan` | input `overscan` | ☑ done (InputsSignOff.spec.ts) |
| `columnOverscan` | input `columnOverscan` | ☑ done (InputsSignOff.spec.ts) |
| `height` | input `height` | ☑ done (InputsSignOff.spec.ts) |
| `width` | input `width` | ☑ done (DataGrid.spec.ts, `e2e/grid-size.spec.ts`) |
| `fitColumns` | input `fitColumns` | ☑ done (FitColumns.spec.ts) |
| `defaultColumn` | input `defaultColumn` | ☑ done (InputsSignOff.spec.ts) |
| `columnRenaming` | input `columnRenaming` | ☑ done (ColumnRename.spec.ts) |
| `selectionMode` | input `selectionMode` | ☑ done (SelectionColumn, RowGrouping specs) |
| `checkboxSelection` | input `checkboxSelection` | ☑ done (InputsSignOff.spec.ts: `false` with multiple, `true` with single) |
| `isRowSelectable` | function input `isRowSelectable` | ☑ done (ServerGrouping.spec.ts) |
| `cellSelection` | input `cellSelection` | ☑ done (ApiRenames.spec.ts) |
| `copyHeaders` | input `copyHeaders` | ☑ done (InputsSignOff.spec.ts) |
| `floatingFilters` | input `floatingFilters` | ☑ done (4b) |
| `filterConditions` | input `filterConditions` | ☑ done (FilterConditions.spec.ts, e2e `filter-conditions.spec.ts`) |
| `dateFilterPresets` | input `dateFilterPresets` | ☑ done (DatePresets.spec.ts, e2e `date-presets.spec.ts`) |
| `exportDefaults` | input `exportDefaults` | ☑ done (ExportOptions.spec.ts, e2e `export-options.spec.ts`) |
| `showToolbar` | input `showToolbar` | ☑ done (4b) |
| `toolbarControls` | input `toolbarControls` | ☑ done (4b) |
| `theme` | input `theme` | ☑ done (InputsSignOff.spec.ts; `e2e/visual.spec.ts` for every preset) |
| `colorMode` | input `colorMode` | ☑ done (InputsSignOff.spec.ts) |
| `locale` | input `locale` | ☑ done (CellEditing, ServerGrouping specs) |
| `dir` | input `dir` | ☑ done (DataGridBehaviour.spec.ts) |
| `classNames` | input `classNames` | ☑ done (ClassNames.spec.ts) |
| `sidebar` | input `sidebar` | ☑ done (4b) |
| `initialConfig` | input `initialConfig` | ☑ done (FitColumns, RowGrouping specs) |
| `config` | input `config` (+ `configChange` output, so `[(config)]` works) | ☑ done (ViewsPanel.spec.ts, InputsSignOff.spec.ts (`[(config)]`)) |
| `onConfigChange` | output `configChange` (`GridConfig`) + output `configChangeDetail` (`{config, change}`) | ☑ done (DataGridBehaviour, GroupPanel specs; `configChange` in InputsSignOff.spec.ts) |
| `storage` | input `storage` | ☑ done (InputsSignOff.spec.ts) |
| `storageKey` | input `storageKey` | ☑ done (InputsSignOff.spec.ts) |
| `configVersion` | input `configVersion` | ☑ done (InputsSignOff.spec.ts) |
| `migrate` | function input `migrate` | ☑ done (InputsSignOff.spec.ts) |
| `views` | input `builtInViews` aliased `'views'` (the class's `views` is the `ViewsApi`) | ☑ done (4b: Views tab and toolbar button) |
| `hotkeys` | input `hotkeys` | ☑ done (4b) |
| `onRowClick` | output `rowClick` | ☑ done (InputsSignOff.spec.ts) |
| `onRowDoubleClick` | output `rowDoubleClick` | ☑ done (MasterDetail.spec.ts) |
| `onCellClick` | output `cellClick` | ☑ done (InputsSignOff.spec.ts) |
| `onCellContextMenu` | function input `onCellContextMenu` (setting it suppresses the native menu) | ☑ done (4d) |
| `onSortChange` | output `sortChange` | ☑ done (DataGridBehaviour, AngularQueryAdapter specs) |
| `onFilterChange` | output `filterChange` emitting `{filters, globalFilter}` | ☑ done (DataGridBehaviour, CellMenu specs) |
| `onColumnOrderChange` | output `columnOrderChange` emitting `{columnOrder, columnId}` | ☑ done (4b: header and sidebar drag, pointer and keyboard; the pointer drag can't cross pinned regions or a root column past a group row, see DECISIONS) |
| `onColumnSizingChange` | output `columnSizingChange` | ☑ done (ApiRenames.spec.ts) |
| `onColumnPinningChange` | output `columnPinningChange` | ☑ done (ApiRenames.spec.ts) |
| `onColumnVisibilityChange` | output `columnVisibilityChange` | ☑ done (InputsSignOff.spec.ts) |
| `onSelectionChange` | output `selectionChange` emitting `{selection, selectedRows}` | ☑ done (CellEditing, RowDrag specs) |
| `onScrollEnd` | output `scrollEnd` | ☑ done (InputsSignOff.spec.ts) |
| `onExport` | output `export` | ☑ done (InputsSignOff.spec.ts) |
| `onRenderError` | output `renderError` | ☑ done (DataGridShell, DataGridBehaviour specs) |
| `getContextMenuItems` | function input `getContextMenuItems` | ☑ done (4d) |
| `emptyState` | input `emptyState: TemplateRef` or `<ng-template gwEmptyState>` | ☑ done (DataGridShell, DataGridBehaviour specs) |
| `loadingState` | input `loadingState: TemplateRef` or `<ng-template gwLoadingState>` | ☑ done (InputsSignOff.spec.ts) |
| `errorState` | `<ng-template gwErrorState let-error let-retry="retry">` or `TemplateRef` input | ☑ done (DataGridShell.spec.ts (`gwErrorState`), InputsSignOff.spec.ts (input)) |
| `toolbar` | `<ng-template gwToolbar let-defaultToolbar>` (place `defaultToolbar` with `ngTemplateOutlet`) | ☑ done (4b: `[toolbar]` input or `DataGridToolbar`; the input wins) |
| `onCellEdit` | function input `onCellEdit` (returns a promise for async save) | ☑ done (4d) |
| `onCellsEdit` | function input `onCellsEdit` (returns a promise for async save) | ☑ done (4d) |
| `editMode` | input `editMode` | ☑ done (4d) |
| `renderDetail` | input `renderDetail` (`TemplateRef<{ $implicit: GridRow }>`) or `<ng-template gwDetail let-row>` (`DataGridDetail`, approved 2026-12-19; the input wins) | ☑ done (4c) |
| `hasDetail` | function input `hasDetail` | ☑ done (4c) |
| `detailHeight` | input `detailHeight` | ☑ done (4c) |
| `detailExpandMode` | input `detailExpandMode` | ☑ done (4c) |
| `onDetailExpandedChange` | output `detailExpandedChange` emitting `{row, expanded}` | ☑ done (4c) |
| `showGroupPanel` | input `showGroupPanel` | ☑ done (4c) |
| `groupPanelSize` | input `groupPanelSize` | ☑ done (4c) |
| `groupPanelHeight` | input `groupPanelHeight` | ☑ done (4c) |
| `showFooterTotals` | input `showFooterTotals` | ☑ done (ColumnColors, ServerGrouping specs) |
| `showSelectionSummary` | input `showSelectionSummary` | ☑ done (SelectionSummary.spec.ts, e2e `sums up the selected cells`) |
| `fetchGroups` | function input `fetchGroups` | ☑ done (ServerGrouping.spec.ts) |
| `groupDefaultExpanded` | input `groupDefaultExpanded` | ☑ done (RowGrouping, ServerGrouping specs) |
| `treeData` | input `treeData` | ☑ done (TreeData.spec.ts) |
| `'aria-label'` | input `ariaLabel` aliased `'aria-label'` | ☑ done (DataGridShell.spec.ts) |

## `DataGridRef` → `DataGrid` instance (`viewChild(DataGrid)`)

All Phase 4. `DataGrid implements DataGridRef<TData>`; getters read signals so app controls see state immediately.

| Member | Status |
| --- | --- |
| `getConfig` | ☑ done (4a) |
| `setConfig` | ☑ done (4a) |
| `resetConfig` | ☑ done (4a) |
| `exportConfig` | ☑ done (4a) |
| `importConfig` | ☑ done (4a) |
| `undo` | ☑ done (4a) |
| `redo` | ☑ done (4a) |
| `canUndo` | ☑ done (4a) |
| `canRedo` | ☑ done (4a) |
| `getSelectedRows` | ☑ done (4a) |
| `getSelectionState` | ☑ done (4a) |
| `clearSelection` | ☑ done (4a) |
| `selectAll` | ☑ done (4a) |
| `exportData` | ☑ done (4a) |
| `copySelection` | ☑ done (4a) |
| `autosizeColumns` | ☑ done (4a) |
| `sizeColumnsToFit` | ☑ done (4a) |
| `setSearch` | ☑ done (4a) |
| `openSidebar` | ☑ done (4b) |
| `closeSidebar` | ☑ done (4a) |
| `openShortcuts` | ☑ done (4b) |
| `views` | ☑ done (4a) |
| `setPagination` | ☑ done: changes the page (4a); a new page scrolls to its top and keeps focus on its first row (4c) |
| `scrollToRow` | ☑ done (4a) |
| `refresh` | ☑ done (4a) |
| `focus` | ☑ done (4a) |
| `expandAll` | ☑ done: tree and grouping (4a), detail panels (4c) |
| `collapseAll` | ☑ done: tree and grouping (4a), detail panels (4c) |
| `setDetailExpanded` | ☑ done (4c) |
| `startEditing` | ☑ done (4a; the editor renders since 4d) |
| `stopEditing` | ☑ done (4a) |

## Locale keys

`en.ts` and `GridLocale` are copied verbatim (Phase 2, drift-checked); every key must be used by the Angular UI exactly where React uses it (Phase 4).

| Group | Keys | Status |
| --- | --- | --- |
| `active…` (1) | `activeFilters` | ☑ used by the UI |
| `align…` (3) | `alignLeft`, `alignCenter`, `alignRight` | ☑ used by the UI |
| `alignment…` (1) | `alignment` | ☑ used by the UI |
| `all…` (1) | `allRowsSelected` | ☑ used by the UI |
| `apply…` (1) | `apply` | ☑ copied; unused by the UI, as in React at the pin |
| `autosize…` (2) | `autosizeColumn`, `autosizeAll` | ☑ used by the UI |
| `built…` (1) | `builtIn` | ☑ used by the UI |
| `cancel…` (1) | `cancel` | ☑ used by the UI |
| `cell…` (1) | `cellAlignment` | ☑ used by the UI |
| `cells…` (2) | `cellsCleared`, `cellsFilled` | ☑ used by the UI |
| `clear…` (5) | `clearSearch`, `clearSort`, `clearFilter`, `clearAllFilters`, `clearSelection` | ☑ used by the UI |
| `close…` (1) | `close` | ☑ used by the UI |
| `code…` (1) | `code` | ☑ used by the UI |
| `collapse…` (2) | `collapseRow`, `collapseAll` | ☑ used by the UI |
| `column…` (2) | `columnMenu`, `columnName` | ☑ used by the UI |
| `columns…` (1) | `columns` | ☑ used by the UI |
| `copy…` (3) | `copySuffix`, `copy`, `copyWithHeaders` | ☑ used by the UI |
| `default…` (1) | `defaultView` | ☑ used by the UI |
| `delete…` (1) | `deleteView` | ☑ used by the UI |
| `density…` (4) | `density`, `densityCompact`, `densityStandard`, `densityComfortable` | ☑ used by the UI |
| `detail…` (2) | `detailColumn`, `detailPanel` | ☑ used by the UI |
| `drag…` (1) | `dragColumn` | ☑ used by the UI |
| `duplicate…` (1) | `duplicateView` | ☑ used by the UI |
| `edit…` (5) | `edit`, `editCell`, `editSaving`, `editSaveFailed`, `editInvalid` | ☑ used by the UI |
| `end…` (1) | `endOfData` | ☑ used by the UI |
| `error…` (1) | `error` | ☑ used by the UI |
| `expand…` (2) | `expandRow`, `expandAll` | ☑ used by the UI |
| `export…` (8) | `export`, `exportCsv`, `exportExcel`, `exportScope`, `exportScopeSelected`, `exportScopeLoaded`, `exportScopeAll`, `exportProgress` | ☑ used by the UI |
| `filter…` (26) | `filter`, `filterContains`, `filterNotContains`, `filterEquals`, `filterStartsWith`, `filterEndsWith`, `filterBlank`, `filterNotBlank`, `filterNotEquals`, `filterLessThan`, `filterLessThanOrEqual`, `filterGreaterThan`, `filterGreaterThanOrEqual`, `filterBetween`, `filterOn`, `filterBefore`, `filterAfter`, `filterToday`, `filterLast7Days`, `filterThisMonth`, `filterValue`, `filterValueTo`, `filterOperator`, `filterSearchValues`, `filterSelectAll`, `filterByValue` | ☑ used by the UI |
| `filters…` (1) | `filters` | ☑ used by the UI |
| `first…` (1) | `firstPage` | ☑ used by the UI |
| `grid…` (1) | `grid` | ☑ used by the UI |
| `group…` (14) | `groupBy`, `groupPanelPlaceholder`, `groupRowCount`, `groupBlank`, `groupLoadError`, `groupByColumn`, `groupChipRoleDescription`, `groupChipInstructions`, `groupChipPickedUp`, `groupChipMoved`, `groupChipOutside`, `groupChipDropped`, `groupChipRemoved`, `groupChipCancelled` | ☑ used by the UI |
| `header…` (1) | `headerAlignment` | ☑ used by the UI |
| `hide…` (1) | `hideColumn` | ☑ used by the UI |
| `invalid…` (1) | `invalidValue` | ☑ used by the UI |
| `last…` (1) | `lastPage` | ☑ used by the UI |
| `loading…` (2) | `loading`, `loadingMore` | ☑ used by the UI |
| `move…` (2) | `moveGroupUp`, `moveGroupDown` | ☑ used by the UI |
| `new…` (1) | `newViewName` | ☑ used by the UI |
| `next…` (1) | `nextPage` | ☑ used by the UI |
| `no…` (4) | `noRows`, `noRowsFiltered`, `noFilterableColumns`, `noView` | ☑ used by the UI |
| `page…` (2) | `pageStatus`, `pageRange` | ☑ used by the UI |
| `pagination…` (1) | `pagination` | ☑ used by the UI |
| `paste…` (1) | `pasteSkipped` | ☑ used by the UI |
| `pin…` (3) | `pinLeft`, `pinRight`, `pin` | ☑ used by the UI |
| `previous…` (1) | `previousPage` | ☑ used by the UI |
| `redo…` (1) | `redo` | ☑ used by the UI |
| `rename…` (2) | `renameView`, `renameColumn` | ☑ used by the UI |
| `render…` (1) | `renderError` | ☑ used by the UI |
| `reset…` (3) | `resetColumn`, `resetColumns`, `reset` | ☑ used by the UI |
| `resize…` (1) | `resizeColumn` | ☑ used by the UI |
| `retry…` (1) | `retry` | ☑ used by the UI |
| `row…` (7) | `rowDragHandle`, `rowDragStart`, `rowDragOver`, `rowDrop`, `rowDragCancel`, `rowGroups`, `rowGroupsEmpty` | ☑ used by the UI |
| `rows…` (3) | `rowsCount`, `rowsSelected`, `rowsPerPage` | ☑ used by the UI |
| `save…` (2) | `saveView`, `saveAsNewView` | ☑ used by the UI |
| `search…` (3) | `search`, `searchPlaceholder`, `searchColumns` | ☑ used by the UI |
| `select…` (3) | `selectRow`, `selectAllRows`, `selectAllAcrossPages` | ☑ used by the UI |
| `server…` (1) | `serverCursorStuck` | ☑ used by the UI |
| `set…` (1) | `setDefaultView` | ☑ used by the UI |
| `shortcut…` (1) | `shortcutLabels` | ☑ used by the UI |
| `shortcuts…` (2) | `shortcuts`, `shortcutsTitle` | ☑ used by the UI |
| `show…` (1) | `showColumn` | ☑ used by the UI |
| `size…` (1) | `sizeColumnsToFit` | ☑ used by the UI |
| `sort…` (2) | `sortAscending`, `sortDescending` | ☑ used by the UI |
| `toggle…` (1) | `toggleSidebar` | ☑ used by the UI |
| `total…` (1) | `total` | ☑ used by the UI |
| `tree…` (1) | `treeColumn` | ☑ used by the UI |
| `undo…` (1) | `undo` | ☑ used by the UI |
| `ungroup…` (1) | `ungroup` | ☑ used by the UI |
| `unpin…` (1) | `unpin` | ☑ used by the UI |
| `view…` (2) | `viewName`, `viewModified` | ☑ used by the UI |
| `views…` (1) | `views` | ☑ used by the UI |

## Tests

Every React test has an Angular twin with the same name and assertions.

Angular-only specs (no React twin): `tests/components/DataGridShell.spec.ts`, `SelectionColumn.spec.ts`, `DataGridRef.spec.ts` (the shell, the selection column and the instance methods, beyond what the twins cover), `DataGridTypes.spec.ts` (template type inference for outputs), `zone.spec.ts` (the grid under Zone.js), `tests/helpers/renderGrid.spec.ts` (the `render(<DataGrid>)` helper), `tests/helpers/renderHook.spec.ts` (the RTL-shaped `renderHook`/`act` helper), `tests/unit/warnOnce.spec.ts`, `tests/unit/injectGridConfig.spec.ts` (teardown), `tests/unit/injectServerGroups.spec.ts` (React covers it through `<DataGrid>`), `tests/unit/treeColumns.spec.ts` and `tests/unit/injectDataGrid.spec.ts` (React covers it through `<DataGrid>`; plus the signal contract and NG0203). Phase 4b: `Keyboard.spec.ts` (navigation keys, copy, align keys, two grids), `Popover.spec.ts` (Escape, outside press, own portal, destroy), `ColumnFilter.spec.ts`, `Toolbar.spec.ts` (`gwToolbar`, typing in the search box, the shortcuts dialog), `Sidebar.spec.ts` and `ColumnDrag.spec.ts` (the keyboard drag bridge and drop-list membership). Phase 4c: `GroupPanel.spec.ts` (chip keyboard bridge, drops across two grids), `RowDragLifecycle.spec.ts` (destroy mid-drag, rows leaving the data) and `DetailTemplate.spec.ts` (`gwDetail`).

| React | `it`/`test` | Angular twin | Phase | Status |
| --- | --- | --- | --- | --- |
| `tests/unit/clipboard.test.ts` | 27 | `projects/datagrid/tests/unit/clipboard.spec.ts` | 2 | ☑ done |
| `tests/unit/columnTree.test.ts` | 58 | `projects/datagrid/tests/unit/columnTree.spec.ts` | 2 | ☑ done |
| `tests/unit/columns.test.ts` | 21 | `projects/datagrid/tests/unit/columns.spec.ts` | 2 | ☑ done |
| `tests/unit/config.test.ts` | 35 | `projects/datagrid/tests/unit/config.spec.ts` | 2 | ☑ done |
| `tests/unit/describeFilter.test.ts` | 2 | `projects/datagrid/tests/unit/describeFilter.spec.ts` | 2 | ☑ done |
| `tests/unit/dropSlots.test.ts` | 8 | `projects/datagrid/tests/unit/dropSlots.spec.ts` | 2 | ☑ done |
| `tests/unit/editOverlay.test.ts` | 3 | `projects/datagrid/tests/unit/editOverlay.spec.ts` | 2 | ☑ done |
| `tests/unit/editParse.test.ts` | 16 | `projects/datagrid/tests/unit/editParse.spec.ts` | 2 | ☑ done |
| `tests/unit/editingSurface.test.ts` | 2 | `projects/datagrid/tests/unit/editingSurface.spec.ts` | 2 | ☑ done |
| `tests/unit/export.test.ts` | 28 | `projects/datagrid/tests/unit/export.spec.ts` | 2 | ☑ done |
| `tests/unit/filterFns.test.ts` | 42 | `projects/datagrid/tests/unit/filterFns.spec.ts` | 2 | ☑ done |
| `tests/unit/groupInsertIndex.test.ts` | 6 | `projects/datagrid/tests/unit/groupInsertIndex.spec.ts` | 2 | ☑ done |
| `tests/unit/locale.test.ts` | 2 | `projects/datagrid/tests/unit/locale.spec.ts` | 2 | ☑ done |
| `tests/unit/misc.test.ts` | 35 | `projects/datagrid/tests/unit/misc.spec.ts` | 2 | ☑ done |
| `tests/unit/pastePlan.test.ts` | 4 | `projects/datagrid/tests/unit/pastePlan.spec.ts` | 2 | ☑ done |
| `tests/unit/planFill.test.ts` | 9 | `projects/datagrid/tests/unit/planFill.spec.ts` | 2 | ☑ done |
| `tests/unit/publicSurface.test.ts` | 3 | `projects/datagrid/tests/unit/publicSurface.spec.ts` | 4a | ☑ done (also lists the Angular-only exports) |
| `tests/unit/publicTypes.test.ts` | 9 | `projects/datagrid/tests/unit/publicTypes.spec.ts` | 3 | ☑ done (`patch`) |
| `tests/unit/selection.test.ts` | 20 | `projects/datagrid/tests/unit/selection.spec.ts` | 2–3 | ☑ done (`patch`, `renderHook` helper) |
| `tests/unit/selectionPerf.test.ts` | 1 | `projects/datagrid/tests/unit/selectionPerf.spec.ts` | 3 | ☑ done (`patch`) |
| `tests/unit/serverGroups.test.ts` | 7 | `projects/datagrid/tests/unit/serverGroups.spec.ts` | 2 | ☑ done |
| `tests/unit/treeData.test.ts` | 18 | `projects/datagrid/tests/unit/treeData.spec.ts` | 2 | ☑ done |
| `tests/unit/useGridConfig.test.ts` | 31 | `projects/datagrid/tests/unit/useGridConfig.spec.ts` | 3 | ☑ done (`patch`, `renderHook` helper) |
| `tests/unit/useInfiniteRows.test.ts` | 23 | `projects/datagrid/tests/unit/useInfiniteRows.spec.ts` | 3 | ☑ done (`patch`, `renderHook` helper) |
| `tests/unit/views.test.ts` | 31 | `projects/datagrid/tests/unit/views.spec.ts` | 2–3 | ☑ done (`patch`, `renderHook` helper) |
| `tests/components/ApiRenames.test.tsx` | 11 | `projects/datagrid/tests/components/ApiRenames.spec.ts` | 4b | ☑ done (`patch`; the detail-panel test in 4c) |
| `tests/components/CellEditing.test.tsx` | 25 | `projects/datagrid/tests/components/CellEditing.spec.ts` | 4d | ☑ 25 of 25 (`patch`). Angular-only: `EditingLifecycle.spec.ts` (an editor whose row leaves, a save after destroy, destroying mid fill drag) |
| `tests/components/CellMenu.test.tsx` | 11 | `projects/datagrid/tests/components/CellMenu.spec.ts` | 4d | ☑ 11 of 11 (`patch`) |
| `tests/components/ClassNames.test.tsx` | 2 | `projects/datagrid/tests/components/ClassNames.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/components/ColumnColors.test.tsx` | 5 | `projects/datagrid/tests/components/ColumnColors.spec.ts` | 4a | ☑ done |
| `tests/components/ColumnRename.test.tsx` | 16 | `projects/datagrid/tests/components/ColumnRename.spec.ts` | 5 | ☑ done |
| `tests/components/DataGrid.test.tsx` | 5 | `projects/datagrid/tests/components/DataGrid.spec.ts` | 4a | ☑ done |
| `tests/components/DataGridBehaviour.test.tsx` | 25 | `projects/datagrid/tests/components/DataGridBehaviour.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/components/EditUndo.test.tsx` | 11 | `projects/datagrid/tests/components/EditUndo.spec.ts` | 4d | ☑ 11 of 11 (`patch`) |
| `tests/components/EditingCore.test.tsx` | 19 | `projects/datagrid/tests/components/EditingCore.spec.ts` | 3 | ☑ done (`patch`: drives `injectDataGrid` through `renderHook`, as React drives `useDataGrid`) |
| `tests/components/EditingDataModes.test.tsx` | 6 | `projects/datagrid/tests/components/EditingDataModes.spec.ts` | 4d | ☑ 6 of 6 (`patch`) |
| `tests/components/EditingReviewFixes.test.tsx` | 9 | `projects/datagrid/tests/components/EditingReviewFixes.spec.ts` | 4d | ☑ 9 of 9 (`patch`) |
| `tests/components/ExternalControls.test.tsx` | 8 | `projects/datagrid/tests/components/ExternalControls.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/components/FillHandle.test.tsx` | 25 | `projects/datagrid/tests/components/FillHandle.spec.ts` | 4d | ☑ 25 of 25 (`patch`). Angular-only: `e2e/fill-handle.spec.ts` (real pointer) |
| `tests/components/FitColumns.test.tsx` | 7 | `projects/datagrid/tests/components/FitColumns.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/components/HeadlessHistory.test.tsx` | 3 | `projects/datagrid/tests/components/HeadlessHistory.spec.ts` | 4a | ☑ done |
| `tests/components/InfiniteCursor.test.tsx` | 1 | `projects/datagrid/tests/components/InfiniteCursor.spec.ts` | 4a | ☑ done |
| `tests/components/MasterDetail.test.tsx` | 26 | `projects/datagrid/tests/components/MasterDetail.spec.ts` | 4c | ☑ 26 of 26 (`patch`; the 2 row-editing tests landed in 4d). Angular-only: nested-panel Escape, a throwing detail template, paste into a nested grid |
| `tests/components/NumberDateFilters.test.tsx` | 3 | `projects/datagrid/tests/components/NumberDateFilters.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/components/Pagination.test.tsx` | 25 | `projects/datagrid/tests/components/Pagination.spec.ts` | 4c | ☑ done (`patch`); Angular-only: an empty grid shows an empty range and disables the page buttons |
| `tests/components/PasteClear.test.tsx` | 8 | `projects/datagrid/tests/components/PasteClear.spec.ts` | 4d | ☑ 8 of 8 (`patch`). Angular-only: the paste-binding warning; `MasterDetail.spec.ts` "paste into a nested grid edits only the nested grid" |
| `tests/components/PinnedRows.test.tsx` | 7 | `projects/datagrid/tests/components/PinnedRows.spec.ts` | 4c | ☑ done (`patch`) |
| `tests/components/ReactQueryAdapter.test.tsx` | 1 | `projects/datagrid/tests/components/ReactQueryAdapter.spec.ts` | 4e | ☑ done (`patch`). Angular-only: `AngularQueryAdapter.spec.ts` (sort and filter refetch from page 1, one fetch per page, a re-keying signal, NG0203, a rendered grid) |
| `tests/components/RowDrag.test.tsx` | 22 | `projects/datagrid/tests/components/RowDrag.spec.ts` | 4c | ☑ done (`patch`); Angular-only lifecycle spec `RowDragLifecycle.spec.ts` |
| `tests/components/RowEditing.test.tsx` | 11 | `projects/datagrid/tests/components/RowEditing.spec.ts` | 4d | ☑ 11 of 11 (`patch`) |
| `tests/components/RowGrouping.test.tsx` | 26 | `projects/datagrid/tests/components/RowGrouping.spec.ts` | 4c | ☑ done (`patch`) |
| `tests/components/ServerGrouping.test.tsx` | 36 | `projects/datagrid/tests/components/ServerGrouping.spec.ts` | 4c | ☑ 36 of 36 (`patch`; the edit-undo test runs since 4d) |
| `tests/components/SidebarTabs.test.tsx` | 18 | `projects/datagrid/tests/components/SidebarTabs.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/components/FilterDraft.test.tsx` | 15 | `projects/datagrid/tests/components/FilterDraft.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/components/FilterConditions.test.tsx` | 21 | `projects/datagrid/tests/components/FilterConditions.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/components/ToolbarControls.test.tsx` | 5 | `projects/datagrid/tests/components/ToolbarControls.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/components/TreeData.test.tsx` | 9 | `projects/datagrid/tests/components/TreeData.spec.ts` | 4c | ☑ done (`patch`) |
| `tests/components/ViewsPanel.test.tsx` | 8 | `projects/datagrid/tests/components/ViewsPanel.spec.ts` | 4b | ☑ done (`patch`) |
| `tests/ssr/ssr.test.tsx` | 5 | `projects/datagrid/tests/ssr/ssr.test.ts` | 4a | ☑ done (`pnpm test:ssr`, against `dist`; plus a server-grouped case and the chrome case: toolbar, floating filters, open sidebar, no `getFilterOptions` call) |

## Playwright specs

| React | Tests | Angular | Phase | Status |
| --- | --- | --- | --- | --- |
| `e2e/a11y.spec.ts` | 2 | `e2e/a11y.spec.ts` | 5 | ☑ done (17 pages scan clean, the landing page since 5c; plus the cell-editing test) |
| `e2e/brand.spec.ts` | 7 | `e2e/brand.spec.ts` | 5 | ☑ done (5c; blocks `**/*.js`: Angular's bundles sit at the site root, not under `assets/`) |
| `e2e/cell-menu.spec.ts` | 2 | `e2e/cell-menu.spec.ts` | 5 | ☑ done (5a; waits for the menu before Escape: Angular renders on the next frame) |
| `e2e/column-colors.spec.ts` | 2 | `e2e/column-colors.spec.ts` | 5 | ☑ done (5a) |
| `e2e/column-renaming.spec.ts` | 3 | `e2e/column-renaming.spec.ts` | 5 | ☑ done |
| `e2e/editing.spec.ts` | 5 | `e2e/editing.spec.ts` | 5 | ☑ done (5b; waits for the roving tabindex before keys; found the fast-typing bug, see DECISIONS) |
| `e2e/external-controls.spec.ts` | 3 | `e2e/external-controls.spec.ts` | 5 | ☑ done (5a) |
| `e2e/fill-handle.spec.ts` | 2 | `e2e/fill-handle.spec.ts` | 5 | ☑ done (5b; the 4d Angular-only test is now `e2e/fill-handle-pointer.spec.ts`) |
| `e2e/fit-columns.spec.ts` | 1 | `e2e/fit-columns.spec.ts` | 5 | ☑ done (5a) |
| `e2e/fit-scrollbars.spec.ts` | 3 | `e2e/fit-scrollbars.spec.ts` | 5 | ☑ done |
| `e2e/grid-size.spec.ts` | 1 | `e2e/grid-size.spec.ts` | 5 | ☑ done (+2 Angular tests for the host element) |
| `e2e/grid.spec.ts` | 17 | `e2e/grid.spec.ts` | 5 | ☑ 17 of 17 (`dragging a group moves all its children` passes since the cross-list bridge, DECISIONS) |
| `e2e/grouping.spec.ts` | 7 | `e2e/grouping.spec.ts` | 5 | ☑ done (5b) |
| `e2e/header.spec.ts` | 2 | `e2e/header.spec.ts` | 5 | ☑ done (5c; one npm request: `@gridwise/angular` has no old package name whose downloads React adds) |
| `e2e/install.spec.ts` | 2 | `e2e/install.spec.ts` | 5 | ☑ done (5c; commands name `@angular/cdk`, a peer Yarn doesn't install) |
| `e2e/landing.spec.ts` | 10 | `e2e/landing.spec.ts` | 5 | ☑ done (5c) |
| `e2e/master-detail.spec.ts` | 5 | `e2e/master-detail.spec.ts` | 5 | ☑ done (5b) |
| `e2e/overview.spec.ts` | 5 | `e2e/overview.spec.ts` | 5 | ☑ done (5c) |
| `e2e/pagination.spec.ts` | 3 | `e2e/pagination.spec.ts` | 5 | ☑ done (5a) |
| `e2e/pinned-rows.spec.ts` | 3 | `e2e/pinned-rows.spec.ts` | 5 | ☑ done (5a) |
| `e2e/row-drag.spec.ts` | 4 | `e2e/row-drag.spec.ts` | 5 | ☑ done (5a) |
| `e2e/sidebar-strip.spec.ts` | 2 | `e2e/sidebar-strip.spec.ts` | 5 | ☑ done (5a) |
| `e2e/tree.spec.ts` | 3 | `e2e/tree.spec.ts` | 5 | ☑ done (5a; waits for the roving tabindex before the first key) |
| `e2e/views.spec.ts` | 1 | `e2e/views.spec.ts` | 5 | ☑ done (5a) |
| `e2e/visual.spec.ts` | 1 | `e2e/visual.spec.ts` | 5 | ☑ done (5c; the visual-parity report against React's baselines reviewed in 6, see DECISIONS; own baselines, recorded in the Playwright image. React's are 224 px wider: its Theming page shows no table of contents, see Findings in React) |

Docs SEO and the framework switcher (2026-12-21, React's uncommitted `feat/docs-seo` branch, ported on request ahead of the pin): `e2e/seo.spec.ts` (React's 6 tests with the Angular titles and URLs, plus "a deep link answers 200 with its own page"; the 404 test requests an unknown path, since `e2e/pages-server.mjs` serves `404.html` the way Pages does) and `e2e/frameworks.spec.ts` (React's 4 tests with Angular as the current framework; the drawer test also checks that Escape closes only the list). Unit twins: `brand/frameworks.spec.ts`, `site/framework-switcher.spec.ts`, `scripts/seo-pages.test.mjs`. See DECISIONS, "Docs SEO and framework switcher".

Phase 1 adds Angular-only specs: `e2e/docs-shell.spec.ts`, `e2e/repro-template.spec.ts`, and the throwaway `e2e/spike-cdk-drag.spec.ts`. Phase 4b adds `e2e/header-drag.spec.ts` (CDK pointer drag in the header and the sidebar, on the unlisted test page `__spike/grid`; it replaces the spike's header tests, whose group-panel and virtualization tests stay until 4c/4e). Phase 4c adds `e2e/group-panel.spec.ts` (on `__spike/grid?groupPanel=…`; it replaces the spike's group-panel test and `spike-drag`) and `e2e/row-drag-pointer.spec.ts` (on `__spike/rows`). Phase 5b moves the Phase 4d fill test to `e2e/fill-handle-pointer.spec.ts`. Phase 5c adds `e2e/landing-live.spec.ts` (the hero's prices tick while on screen). Phase 5a adds `e2e/example-card.spec.ts` (the example card's tabs, copy button and theme) and `e2e/examples-smoke.spec.ts` (every example on every page loads without console errors).

## Docs examples

| React | Angular | Phase | Status |
| --- | --- | --- | --- |
| `apps/docs/src/examples/Alignment.tsx` | `projects/docs/src/app/examples/alignment.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/ApiStorage.tsx` | `projects/docs/src/app/examples/api-storage.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/BasicGrid.tsx` | `projects/docs/src/app/examples/basic-grid.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/CellEditing.tsx` | `projects/docs/src/app/examples/cell-editing.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/CellMenu.tsx` | `projects/docs/src/app/examples/cell-menu.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/CellRange.tsx` | `projects/docs/src/app/examples/cell-range.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/ColumnColors.tsx` | `projects/docs/src/app/examples/column-colors.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/ColumnRenaming.tsx` | `projects/docs/src/app/examples/column-renaming.ts` | 5 | ☑ done |
| `apps/docs/src/examples/ControlledConfig.tsx` | `projects/docs/src/app/examples/controlled-config.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/CustomEditor.tsx` | `projects/docs/src/app/examples/custom-editor.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/CustomTheme.tsx` | `projects/docs/src/app/examples/custom-theme.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/DragAndDrop.tsx` | `projects/docs/src/app/examples/drag-and-drop.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/EmptyLoading.tsx` | `projects/docs/src/app/examples/empty-loading.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/ErrorHandling.tsx` | `projects/docs/src/app/examples/error-handling.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/Export.tsx` | `projects/docs/src/app/examples/export.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/ExportAll.tsx` | `projects/docs/src/app/examples/export-all.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/ExternalControls.tsx` | `projects/docs/src/app/examples/external-controls.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/FillHandle.tsx` | `projects/docs/src/app/examples/fill-handle.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/Filtering.tsx` | `projects/docs/src/app/examples/filtering.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/FitColumns.tsx` | `projects/docs/src/app/examples/fit-columns.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/GridSize.tsx` | `projects/docs/src/app/examples/grid-size.ts` | 5 | ☑ done |
| `apps/docs/src/examples/GroupPanelSizes.tsx` | `projects/docs/src/app/examples/group-panel-sizes.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/GroupedColumns.tsx` | `projects/docs/src/app/examples/grouped-columns.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/HeaderMenu.tsx` | `projects/docs/src/app/examples/header-menu.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/Headless.tsx` | `projects/docs/src/app/examples/headless.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/Hotkeys.tsx` | `projects/docs/src/app/examples/hotkeys.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/I18nRtl.tsx` | `projects/docs/src/app/examples/i18n-rtl.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/InfiniteReactQuery.tsx` | `projects/docs/src/app/examples/infinite-react-query.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/InfiniteScroll.tsx` | `projects/docs/src/app/examples/infinite-scroll.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/KitchenSink.tsx` | `projects/docs/src/app/examples/kitchen-sink.ts` | 5 | ☑ done (5c) |
| `apps/docs/src/examples/KitchenSinkServer.tsx` | `projects/docs/src/app/examples/kitchen-sink-server.ts` | 5 | ☑ done (5c) |
| `apps/docs/src/examples/MasterDetail.tsx` | `projects/docs/src/app/examples/master-detail.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/MasterDetailForm.tsx` | `projects/docs/src/app/examples/master-detail-form.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/MasterDetailSingle.tsx` | `projects/docs/src/app/examples/master-detail-single.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/MultiSort.tsx` | `projects/docs/src/app/examples/multi-sort.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/Pagination.tsx` | `projects/docs/src/app/examples/pagination.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/PerfBench.tsx` | `projects/docs/src/app/examples/perf-bench.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/Persistence.tsx` | `projects/docs/src/app/examples/persistence.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/PinnedRows.tsx` | `projects/docs/src/app/examples/pinned-rows.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/Pinning.tsx` | `projects/docs/src/app/examples/pinning.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/Playground.tsx` | `projects/docs/src/app/examples/playground.ts` | 5 | ☑ done (5c) |
| `apps/docs/src/examples/QuickStart.tsx` | `projects/docs/src/app/examples/quick-start.ts` | 5 | ☑ done (5c) |
| `apps/docs/src/examples/Resizing.tsx` | `projects/docs/src/app/examples/resizing.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/RowDrag.tsx` | `projects/docs/src/app/examples/row-drag.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/RowEditing.tsx` | `projects/docs/src/app/examples/row-editing.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/RowGroupingGrid.tsx` | `projects/docs/src/app/examples/row-grouping-grid.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/RowSelection.tsx` | `projects/docs/src/app/examples/row-selection.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/SavedViews.tsx` | `projects/docs/src/app/examples/saved-views.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/SelectAcrossPages.tsx` | `projects/docs/src/app/examples/select-across-pages.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/ServerFilters.tsx` | `projects/docs/src/app/examples/server-filters.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/ServerGroupingGrid.tsx` | `projects/docs/src/app/examples/server-grouping-grid.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/ServerPagination.tsx` | `projects/docs/src/app/examples/server-pagination.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/Sidebar.tsx` | `projects/docs/src/app/examples/sidebar.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/SpreadsheetEditing.tsx` | `projects/docs/src/app/examples/spreadsheet-editing.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/Theming.tsx` | `projects/docs/src/app/examples/theming.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/ToolbarControls.tsx` | `projects/docs/src/app/examples/toolbar-controls.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/TourCustom.tsx` | `projects/docs/src/app/examples/tour-custom.ts` | 5 | ☑ done (5c) |
| `apps/docs/src/examples/TourTree.tsx` | `projects/docs/src/app/examples/tour-tree.ts` | 5 | ☑ done (5c) |
| `apps/docs/src/examples/TreeData.tsx` | `projects/docs/src/app/examples/tree-data.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/TreeDataOrgChart.tsx` | `projects/docs/src/app/examples/tree-data-org-chart.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/TreeRowDrag.tsx` | `projects/docs/src/app/examples/tree-row-drag.ts` | 5 | ☑ done (5a) |
| `apps/docs/src/examples/UrlState.tsx` | `projects/docs/src/app/examples/url-state.ts` | 5 | ☑ done (5b) |
| `apps/docs/src/examples/Virtualization.tsx` | `projects/docs/src/app/examples/virtualization.ts` | 5 | ☑ done (5a) |

Shared example helpers (`columns.ts`, `mockApi.ts`, `toolbar.ts`) are ported with the first example that needs them.

## Docs pages

| React | Angular | Phase | Status |
| --- | --- | --- | --- |
| `apps/docs/src/pages/advanced/cell-editing.mdx` | `projects/docs/src/pages/advanced/cell-editing.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/advanced/fill-handle.mdx` | `projects/docs/src/pages/advanced/fill-handle.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/advanced/master-detail.mdx` | `projects/docs/src/pages/advanced/master-detail.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/advanced/row-grouping.mdx` | `projects/docs/src/pages/advanced/row-grouping.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/api/column-def.mdx` | `projects/docs/src/pages/api/column-def.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/api/config.mdx` | `projects/docs/src/pages/api/config.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/api/events.mdx` | `projects/docs/src/pages/api/events.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/api/props.mdx` | `projects/docs/src/pages/api/props.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/api/ref.mdx` | `projects/docs/src/pages/api/ref.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/api/storage.mdx` | `projects/docs/src/pages/api/storage.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/changelog.mdx` | `projects/docs/src/pages/changelog.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/contributing.mdx` | `projects/docs/src/pages/contributing.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/features/alignment.mdx` | `projects/docs/src/pages/features/alignment.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/cell-range.mdx` | `projects/docs/src/pages/features/cell-range.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/column-colors.mdx` | `projects/docs/src/pages/features/column-colors.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/column-renaming.mdx` | `projects/docs/src/pages/features/column-renaming.md` | 5 | ☑ done |
| `apps/docs/src/pages/features/drag-and-drop.mdx` | `projects/docs/src/pages/features/drag-and-drop.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/error-handling.mdx` | `projects/docs/src/pages/features/error-handling.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/export.mdx` | `projects/docs/src/pages/features/export.md` | 5 | ☑ done (5a; its table since 5b) |
| `apps/docs/src/pages/features/external-controls.mdx` | `projects/docs/src/pages/features/external-controls.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/filtering.mdx` | `projects/docs/src/pages/features/filtering.md` | 5 | ☑ done (5a; its table since 5b) |
| `apps/docs/src/pages/features/grouped-columns.mdx` | `projects/docs/src/pages/features/grouped-columns.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/header-menu.mdx` | `projects/docs/src/pages/features/header-menu.md` | 5 | ☑ done (5a; its table since 5b) |
| `apps/docs/src/pages/features/i18n-rtl.mdx` | `projects/docs/src/pages/features/i18n-rtl.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/features/infinite-scroll.mdx` | `projects/docs/src/pages/features/infinite-scroll.md` | 5 | ☑ done (5a; its table since 5b) |
| `apps/docs/src/pages/features/pagination.mdx` | `projects/docs/src/pages/features/pagination.md` | 5 | ☑ done (5a; its table since 5b) |
| `apps/docs/src/pages/features/persistence.mdx` | `projects/docs/src/pages/features/persistence.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/pinned-rows.mdx` | `projects/docs/src/pages/features/pinned-rows.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/pinning.mdx` | `projects/docs/src/pages/features/pinning.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/resizing.mdx` | `projects/docs/src/pages/features/resizing.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/row-drag.mdx` | `projects/docs/src/pages/features/row-drag.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/row-selection.mdx` | `projects/docs/src/pages/features/row-selection.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/saved-views.mdx` | `projects/docs/src/pages/features/saved-views.md` | 5 | ☑ done (5a; its table since 5b) |
| `apps/docs/src/pages/features/sidebar.mdx` | `projects/docs/src/pages/features/sidebar.md` | 5 | ☑ done (5a; its table since 5b) |
| `apps/docs/src/pages/features/sorting.mdx` | `projects/docs/src/pages/features/sorting.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/toolbar.mdx` | `projects/docs/src/pages/features/toolbar.md` | 5 | ☑ done (5a; its table since 5b) |
| `apps/docs/src/pages/features/tree-data.mdx` | `projects/docs/src/pages/features/tree-data.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/features/virtualization.mdx` | `projects/docs/src/pages/features/virtualization.md` | 5 | ☑ done (5a) |
| `apps/docs/src/pages/getting-started.mdx` | `projects/docs/src/pages/getting-started.md` | 1 | ☑ done (5a) |
| `apps/docs/src/pages/headless.mdx` | `projects/docs/src/pages/headless.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/hotkeys.mdx` | `projects/docs/src/pages/hotkeys.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/index.mdx` | `projects/docs/src/app/overview/overview.ts` (the `''` route; React's `components/{landing,overview}` are `projects/docs/src/app/overview/*`) | 5 | ☑ done (5c) |
| `apps/docs/src/pages/performance.mdx` | `projects/docs/src/pages/performance.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/playground.mdx` | `projects/docs/src/pages/playground.md` | 5 | ☑ done (5c) |
| `apps/docs/src/pages/recipes.mdx` | `projects/docs/src/pages/recipes.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/theming.mdx` | `projects/docs/src/pages/theming.md` | 5 | ☑ done (5b) |
| `apps/docs/src/pages/versioning.mdx` | `projects/docs/src/pages/versioning.md` | 5 | ☑ done (5b) |
