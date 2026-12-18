# Feature parity: @gridwise/react → @gridwise/angular

Every public piece of `@gridwise/react` at [`ab7d19b`](https://github.com/normanaranez/react-gridwise/tree/ab7d19bcb3efa421c69c851327795efd0f2b1566) (4.6.1) and its Angular counterpart. The pinned commit is the one in `scripts/core-drift.json`; moving it means re-running this inventory and the drift check. API mapping rules: spec §5.3 (`docs/superpowers/specs/2026-12-17-angular-port-design.md`). Intentional differences: `docs/DECISIONS.md`.

**Status:** ☐ todo · ◐ in progress · ☑ done + tested · ⚠ needs decision. A row is ☑ only when its Angular twin exists and its tests (same names, same assertions) pass.

**Phases:** 2 core (pure modules, verbatim) · 3 headless (`injectDataGrid`, `inject*`) · 4 UI (`DataGrid`, components, `./angular-query`, `ng add`) · 5 docs + e2e · 6 parity sign-off.

## Scope

| What | React | Angular |
| --- | --- | --- |
| Library source | 107 files, 14,353 lines | ☐ |
| Entry points | 4 (`.`, `./headless`, `./react-query`, `./styles.css`) | ◐ 4 declared (`.`, `./headless`, `./angular-query`, `./styles.css`), placeholders |
| Exports | 228 across the 3 JS entries | ☐ |
| `DataGrid` props | 86 | ☐ |
| `DataGridRef` members | 31 | ☐ |
| Locale keys (`GridLocale`) | 164 | ☐ |
| Vitest files / `it`·`test` calls | 56 / 814 (812 tests at run time) | ☐ |
| Playwright specs / tests | 22 / 89 (+ visual baselines) | ☐ |
| Docs examples | 61 | ◐ 1 placeholder (`Hello`) |
| Docs pages | 46 | ◐ 1 (`getting-started`) |

## React after the pin

react-gridwise has moved on since `ab7d19b`. These commits are **not** part of the port until the pin moves (spec §5; ask the user first):

- `f01f4a9` chore: version packages (#71)
- `e57b2a9` fix(resize): fit columns to the true width on high-DPI displays (#70)
- `d29c28a` chore: version packages (#69)
- `d78d309` feat(grid): add width prop, defaulting to 100% (#68)
- `b6e7453` chore: version packages (#67)
- `133280f` fix(fit): keep the scrollbar's room so fitColumns can't loop (#66)

## Findings in React

Anything in React that looks like a bug is listed here and asked about, never silently fixed or copied (CLAUDE.md rule 9).

| Where | What | Status |
| --- | --- | --- |
| — | none yet | — |

## Exports

### `@gridwise/react` → `@gridwise/angular`

| React | Kind | Defined in | Angular | Phase | Status |
| --- | --- | --- | --- | --- | --- |
| `AggregationKind` | type | `src/types.ts` | `AggregationKind` | 2 | ☐ todo |
| `aggregations` | value | `src/features/grouping/aggregations.ts` | `aggregations` | 2 | ☐ todo |
| `Align` | type | `src/types.ts` | `Align` | 2 | ☐ todo |
| `AlignmentConfig` | type | `src/types.ts` | `AlignmentConfig` | 2 | ☐ todo |
| `antdTheme` | value | `src/theme/presets/antd.ts` | `antdTheme` | 2 | ☐ todo |
| `BivariantFn` | type | `src/types.ts` | `BivariantFn` | 2 | ☐ todo |
| `bootstrapTheme` | value | `src/theme/presets/bootstrap.ts` | `bootstrapTheme` | 2 | ☐ todo |
| `CellEditorProps` | type | `src/types.ts` | `CellEditorProps` | 2 | ☐ todo |
| `CellEditParams` | type | `src/types.ts` | `CellEditParams` | 2 | ☐ todo |
| `CellEventParams` | type | `src/types.ts` | `CellEventParams` | 2 | ☐ todo |
| `chakraTheme` | value | `src/theme/presets/chakra.ts` | `chakraTheme` | 2 | ☐ todo |
| `ClassNameSlot` | type | `src/types.ts` | `ClassNameSlot` | 2 | ☐ todo |
| `ColorMode` | type | `src/types.ts` | `ColorMode` | 2 | ☐ todo |
| `ColumnFilterValue` | type | `src/features/filter/filterFns.ts` | `ColumnFilterValue` | 2 | ☐ todo |
| `ColumnInfo` | type | `src/core/columns.ts` | `ColumnInfo` | 2 | ☐ todo |
| `ColumnNode` | type | `src/core/columnTree.ts` | `ColumnNode` | 2 | ☐ todo |
| `CONFIG_VERSION` | value | `src/features/persistence/config.ts` | `CONFIG_VERSION` | 2 | ☐ todo |
| `ConfigChangeMeta` | type | `src/types.ts` | `ConfigChangeMeta` | 2 | ☐ todo |
| `configsEqual` | value | `src/features/persistence/config.ts` | `configsEqual` | 2 | ☐ todo |
| `ContextMenuItem` | type | `src/types.ts` | `ContextMenuItem` | 2 | ☐ todo |
| `ContextMenuParams` | type | `src/types.ts` | `ContextMenuParams` | 2 | ☐ todo |
| `DataGrid` | component | `src/DataGrid.tsx` | `DataGrid` | 4 | ☐ todo |
| `DataGridInstance` | type | `src/core/useDataGrid.ts` | `DataGridInstance` | 2 | ☐ todo |
| `DataGridProps` | type | `src/types.ts` | `DataGridProps` | 2 | ☐ todo |
| `DataGridRef` | type | `src/types.ts` | `DataGridRef` | 2 | ☐ todo |
| `DataGridThemeProvider` | component | `src/theme/ThemeProvider.tsx` | `DataGridThemeProvider` | 4 | ☐ todo |
| `DataQuery` | type | `src/features/infinite/useInfiniteRows.ts` | `DataQuery` | 2 | ☐ todo |
| `DataState` | type | `src/core/useDataGrid.ts` | `DataState` | 2 | ☐ todo |
| `DateFilterValue` | type | `src/features/filter/filterFns.ts` | `DateFilterValue` | 2 | ☐ todo |
| `defaultDensity` | value | `src/theme/tokens.ts` | `defaultDensity` | 2 | ☐ todo |
| `defaultHotkeys` | value | `src/features/hotkeys/useGridHotkeys.ts` | `defaultHotkeys` | 2 | ☐ todo |
| `defaultTheme` | value | `src/theme/presets/default.ts` | `defaultTheme` | 2 | ☐ todo |
| `Density` | type | `src/types.ts` | `Density` | 2 | ☐ todo |
| `DensityTokens` | type | `src/theme/tokens.ts` | `DensityTokens` | 2 | ☐ todo |
| `EditMove` | type | `src/types.ts` | `EditMove` | 2 | ☐ todo |
| `en` | value | `src/features/i18n/locales/en.ts` | `en` | 2 | ☐ todo |
| `ExportCellValue` | type | `src/types.ts` | `ExportCellValue` | 2 | ☐ todo |
| `ExportFormat` | type | `src/types.ts` | `ExportFormat` | 2 | ☐ todo |
| `ExportOptions` | type | `src/types.ts` | `ExportOptions` | 2 | ☐ todo |
| `ExportScope` | type | `src/types.ts` | `ExportScope` | 2 | ☐ todo |
| `ExternalDataSource` | type | `src/types.ts` | `ExternalDataSource` | 2 | ☐ todo |
| `FetchAllParams` | type | `src/types.ts` | `FetchAllParams` | 2 | ☐ todo |
| `FetchGroups` | type | `src/types.ts` | `FetchGroups` | 2 | ☐ todo |
| `FetchGroupsParams` | type | `src/types.ts` | `FetchGroupsParams` | 2 | ☐ todo |
| `FetchGroupsResult` | type | `src/types.ts` | `FetchGroupsResult` | 2 | ☐ todo |
| `FetchPage` | type | `src/types.ts` | `FetchPage` | 2 | ☐ todo |
| `FetchPageParams` | type | `src/types.ts` | `FetchPageParams` | 2 | ☐ todo |
| `FetchPageResult` | type | `src/types.ts` | `FetchPageResult` | 2 | ☐ todo |
| `FilterItem` | type | `src/types.ts` | `FilterItem` | 2 | ☐ todo |
| `FilterType` | type | `src/types.ts` | `FilterType` | 2 | ☐ todo |
| `GridActions` | type | `src/core/useDataGrid.ts` | `GridActions` | 2 | ☐ todo |
| `GridCell` | type | `src/types.ts` | `GridCell` | 2 | ☐ todo |
| `GridColumn` | type | `src/types.ts` | `GridColumn` | 2 | ☐ todo |
| `GridColumnDef` | type | `src/types.ts` | `GridColumnDef` | 2 | ☐ todo |
| `GridColumnMeta` | type | `src/types.ts` | `GridColumnMeta` | 2 | ☐ todo |
| `GridConfig` | type | `src/types.ts` | `GridConfig` | 2 | ☐ todo |
| `GridConfigApi` | type | `src/features/persistence/useGridConfig.ts` | `GridConfigApi` | 2 | ☐ todo |
| `GridConfigInput` | type | `src/types.ts` | `GridConfigInput` | 2 | ☐ todo |
| `GridEditingApi` | type | `src/types.ts` | `GridEditingApi` | 2 | ☐ todo |
| `GridFeatures` | type | `src/core/features.ts` | `GridFeatures` | 2 | ☐ todo |
| `GridHeader` | type | `src/types.ts` | `GridHeader` | 2 | ☐ todo |
| `GridHistory` | type | `src/types.ts` | `GridHistory` | 2 | ☐ todo |
| `GridHotkeyAction` | type | `src/types.ts` | `GridHotkeyAction` | 2 | ☐ todo |
| `GridLocale` | type | `src/features/i18n/locales/en.ts` | `GridLocale` | 2 | ☐ todo |
| `GridPaginationApi` | type | `src/types.ts` | `GridPaginationApi` | 2 | ☐ todo |
| `GridRow` | type | `src/types.ts` | `GridRow` | 2 | ☐ todo |
| `GridTheme` | type | `src/theme/tokens.ts` | `GridTheme` | 2 | ☐ todo |
| `GridTokens` | type | `src/theme/tokens.ts` | `GridTokens` | 2 | ☐ todo |
| `GridView` | type | `src/types.ts` | `GridView` | 2 | ☐ todo |
| `GroupResult` | type | `src/types.ts` | `GroupResult` | 2 | ☐ todo |
| `HotkeysOptions` | type | `src/types.ts` | `HotkeysOptions` | 2 | ☐ todo |
| `InfiniteStatus` | type | `src/features/infinite/useInfiniteRows.ts` | `InfiniteStatus` | 2 | ☐ todo |
| `localStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `localStorageAdapter` | 2 | ☐ todo |
| `matchFilter` | value | `src/features/filter/filterFns.ts` | `matchFilter` | 2 | ☐ todo |
| `materialTheme` | value | `src/theme/presets/material.ts` | `materialTheme` | 2 | ☐ todo |
| `memoryStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `memoryStorageAdapter` | 2 | ☐ todo |
| `mergeLocale` | value | `src/features/i18n/LocaleProvider.tsx` | `mergeLocale` | 4 | ☐ todo |
| `MigrateFn` | type | `src/features/persistence/config.ts` | `MigrateFn` | 2 | ☐ todo |
| `noopStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `noopStorageAdapter` | 2 | ☐ todo |
| `NumberFilterValue` | type | `src/features/filter/filterFns.ts` | `NumberFilterValue` | 2 | ☐ todo |
| `PaginationState` | type | `src/types.ts` | `PaginationState` | 2 | ☐ todo |
| `PinSide` | type | `src/types.ts` | `PinSide` | 2 | ☐ todo |
| `RowDropEvent` | type | `src/types.ts` | `RowDropEvent` | 2 | ☐ todo |
| `RowSelectionApi` | type | `src/features/selection/useRowSelection.ts` | `RowSelectionApi` | 2 | ☐ todo |
| `SelectionMode` | type | `src/types.ts` | `SelectionMode` | 2 | ☐ todo |
| `SelectionState` | type | `src/types.ts` | `SelectionState` | 2 | ☐ todo |
| `ServerGroupsApi` | type | `src/publicTypes.ts` | `ServerGroupsApi` | 2 | ☐ todo |
| `ServerNode` | type | `src/features/grouping/serverGroups.ts` | `ServerNode` | 2 | ☐ todo |
| `sessionStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `sessionStorageAdapter` | 2 | ☐ todo |
| `SetFilterValue` | type | `src/features/filter/filterFns.ts` | `SetFilterValue` | 2 | ☐ todo |
| `shadcnTheme` | value | `src/theme/presets/shadcn.ts` | `shadcnTheme` | 2 | ☐ todo |
| `ShortcutLabel` | type | `src/features/i18n/locales/en.ts` | `ShortcutLabel` | 2 | ☐ todo |
| `SidebarOptions` | type | `src/types.ts` | `SidebarOptions` | 2 | ☐ todo |
| `SidebarTab` | type | `src/types.ts` | `SidebarTab` | 2 | ☐ todo |
| `SortItem` | type | `src/types.ts` | `SortItem` | 2 | ☐ todo |
| `StorageAdapter` | type | `src/types.ts` | `StorageAdapter` | 2 | ☐ todo |
| `TextFilterValue` | type | `src/features/filter/filterFns.ts` | `TextFilterValue` | 2 | ☐ todo |
| `ThemeInput` | type | `src/theme/tokens.ts` | `ThemeInput` | 2 | ☐ todo |
| `ThemeName` | type | `src/theme/presets/index.ts` | `ThemeName` | 2 | ☐ todo |
| `ThemeOverrides` | type | `src/theme/tokens.ts` | `ThemeOverrides` | 2 | ☐ todo |
| `themes` | value | `src/theme/presets/index.ts` | `themes` | 2 | ☐ todo |
| `ToolbarControls` | type | `src/types.ts` | `ToolbarControls` | 2 | ☐ todo |
| `TREE_COLUMN_ID` | value | `src/features/tree/treeData.ts` | `TREE_COLUMN_ID` | 2 | ☐ todo |
| `TreeDataCommonOptions` | type | `src/types.ts` | `TreeDataCommonOptions` | 2 | ☐ todo |
| `TreeDataOptions` | type | `src/types.ts` | `TreeDataOptions` | 2 | ☐ todo |
| `TreeState` | type | `src/features/tree/useTreeData.ts` | `TreeState` | 2 | ☐ todo |
| `UpdateOptions` | type | `src/features/persistence/useGridConfig.ts` | `UpdateOptions` | 2 | ☐ todo |
| `useDataGrid` | hook | `src/core/useDataGrid.ts` | `injectDataGrid` | 3 | ☐ todo |
| `UseDataGridOptions` | type | `src/core/useDataGrid.ts` | `InjectDataGridOptions` | 2 | ☐ todo |
| `ViewsApi` | type | `src/features/persistence/views.ts` | `ViewsApi` | 2 | ☐ todo |
| `ViewsState` | type | `src/types.ts` | `ViewsState` | 2 | ☐ todo |

### `@gridwise/react/headless` → `@gridwise/angular/headless`

| React | Kind | Defined in | Angular | Phase | Status |
| --- | --- | --- | --- | --- | --- |
| `AggregationKind` | type | `src/types.ts` | `AggregationKind` | 2 | ☐ todo |
| `Align` | type | `src/types.ts` | `Align` | 2 | ☐ todo |
| `AlignmentConfig` | type | `src/types.ts` | `AlignmentConfig` | 2 | ☐ todo |
| `BivariantFn` | type | `src/types.ts` | `BivariantFn` | 2 | ☐ todo |
| `CellEditorProps` | type | `src/types.ts` | `CellEditorProps` | 2 | ☐ todo |
| `CellEditParams` | type | `src/types.ts` | `CellEditParams` | 2 | ☐ todo |
| `CellEventParams` | type | `src/types.ts` | `CellEventParams` | 2 | ☐ todo |
| `ClassNameSlot` | type | `src/types.ts` | `ClassNameSlot` | 2 | ☐ todo |
| `ColorMode` | type | `src/types.ts` | `ColorMode` | 2 | ☐ todo |
| `ColumnFilterValue` | type | `src/features/filter/filterFns.ts` | `ColumnFilterValue` | 2 | ☐ todo |
| `ColumnInfo` | type | `src/core/columns.ts` | `ColumnInfo` | 2 | ☐ todo |
| `ColumnNode` | type | `src/core/columnTree.ts` | `ColumnNode` | 2 | ☐ todo |
| `CONFIG_VERSION` | value | `src/features/persistence/config.ts` | `CONFIG_VERSION` | 2 | ☐ todo |
| `ConfigChangeMeta` | type | `src/types.ts` | `ConfigChangeMeta` | 2 | ☐ todo |
| `configsEqual` | value | `src/features/persistence/config.ts` | `configsEqual` | 2 | ☐ todo |
| `ContextMenuItem` | type | `src/types.ts` | `ContextMenuItem` | 2 | ☐ todo |
| `ContextMenuParams` | type | `src/types.ts` | `ContextMenuParams` | 2 | ☐ todo |
| `countSelected` | value | `src/features/selection/useRowSelection.ts` | `countSelected` | 2 | ☐ todo |
| `DataGridInstance` | type | `src/core/useDataGrid.ts` | `DataGridInstance` | 2 | ☐ todo |
| `DataGridProps` | type | `src/types.ts` | `DataGridProps` | 2 | ☐ todo |
| `DataGridRef` | type | `src/types.ts` | `DataGridRef` | 2 | ☐ todo |
| `DataQuery` | type | `src/features/infinite/useInfiniteRows.ts` | `DataQuery` | 2 | ☐ todo |
| `DataState` | type | `src/core/useDataGrid.ts` | `DataState` | 2 | ☐ todo |
| `DateFilterOp` | type | `src/features/filter/filterFns.ts` | `DateFilterOp` | 2 | ☐ todo |
| `DateFilterValue` | type | `src/features/filter/filterFns.ts` | `DateFilterValue` | 2 | ☐ todo |
| `Density` | type | `src/types.ts` | `Density` | 2 | ☐ todo |
| `EditMove` | type | `src/types.ts` | `EditMove` | 2 | ☐ todo |
| `en` | value | `src/features/i18n/locales/en.ts` | `en` | 2 | ☐ todo |
| `ExportCellValue` | type | `src/types.ts` | `ExportCellValue` | 2 | ☐ todo |
| `ExportFormat` | type | `src/types.ts` | `ExportFormat` | 2 | ☐ todo |
| `ExportOptions` | type | `src/types.ts` | `ExportOptions` | 2 | ☐ todo |
| `ExportScope` | type | `src/types.ts` | `ExportScope` | 2 | ☐ todo |
| `ExternalDataSource` | type | `src/types.ts` | `ExternalDataSource` | 2 | ☐ todo |
| `FetchAllParams` | type | `src/types.ts` | `FetchAllParams` | 2 | ☐ todo |
| `FetchGroups` | type | `src/types.ts` | `FetchGroups` | 2 | ☐ todo |
| `FetchGroupsParams` | type | `src/types.ts` | `FetchGroupsParams` | 2 | ☐ todo |
| `FetchGroupsResult` | type | `src/types.ts` | `FetchGroupsResult` | 2 | ☐ todo |
| `FetchPage` | type | `src/types.ts` | `FetchPage` | 2 | ☐ todo |
| `FetchPageParams` | type | `src/types.ts` | `FetchPageParams` | 2 | ☐ todo |
| `FetchPageResult` | type | `src/types.ts` | `FetchPageResult` | 2 | ☐ todo |
| `FilterItem` | type | `src/types.ts` | `FilterItem` | 2 | ☐ todo |
| `FilterType` | type | `src/types.ts` | `FilterType` | 2 | ☐ todo |
| `GridActions` | type | `src/core/useDataGrid.ts` | `GridActions` | 2 | ☐ todo |
| `GridCell` | type | `src/types.ts` | `GridCell` | 2 | ☐ todo |
| `GridColumn` | type | `src/types.ts` | `GridColumn` | 2 | ☐ todo |
| `GridColumnDef` | type | `src/types.ts` | `GridColumnDef` | 2 | ☐ todo |
| `GridColumnMeta` | type | `src/types.ts` | `GridColumnMeta` | 2 | ☐ todo |
| `GridConfig` | type | `src/types.ts` | `GridConfig` | 2 | ☐ todo |
| `GridConfigApi` | type | `src/features/persistence/useGridConfig.ts` | `GridConfigApi` | 2 | ☐ todo |
| `GridConfigInput` | type | `src/types.ts` | `GridConfigInput` | 2 | ☐ todo |
| `GridEditingApi` | type | `src/types.ts` | `GridEditingApi` | 2 | ☐ todo |
| `GridFeatures` | type | `src/core/features.ts` | `GridFeatures` | 2 | ☐ todo |
| `GridHeader` | type | `src/types.ts` | `GridHeader` | 2 | ☐ todo |
| `GridHistory` | type | `src/types.ts` | `GridHistory` | 2 | ☐ todo |
| `GridHotkeyAction` | type | `src/types.ts` | `GridHotkeyAction` | 2 | ☐ todo |
| `GridLocale` | type | `src/features/i18n/locales/en.ts` | `GridLocale` | 2 | ☐ todo |
| `GridPaginationApi` | type | `src/types.ts` | `GridPaginationApi` | 2 | ☐ todo |
| `GridRow` | type | `src/types.ts` | `GridRow` | 2 | ☐ todo |
| `GridTheme` | type | `src/theme/tokens.ts` | `GridTheme` | 2 | ☐ todo |
| `GridView` | type | `src/types.ts` | `GridView` | 2 | ☐ todo |
| `GroupResult` | type | `src/types.ts` | `GroupResult` | 2 | ☐ todo |
| `HotkeysOptions` | type | `src/types.ts` | `HotkeysOptions` | 2 | ☐ todo |
| `InfiniteStatus` | type | `src/features/infinite/useInfiniteRows.ts` | `InfiniteStatus` | 2 | ☐ todo |
| `isColumnFilterValue` | value | `src/features/filter/filterFns.ts` | `isColumnFilterValue` | 2 | ☐ todo |
| `isFilterEmpty` | value | `src/features/filter/filterFns.ts` | `isFilterEmpty` | 2 | ☐ todo |
| `isRowSelected` | value | `src/features/selection/useRowSelection.ts` | `isRowSelected` | 2 | ☐ todo |
| `localStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `localStorageAdapter` | 2 | ☐ todo |
| `matchDate` | value | `src/features/filter/filterFns.ts` | `matchDate` | 2 | ☐ todo |
| `matchFilter` | value | `src/features/filter/filterFns.ts` | `matchFilter` | 2 | ☐ todo |
| `matchGlobal` | value | `src/features/filter/filterFns.ts` | `matchGlobal` | 2 | ☐ todo |
| `matchNumber` | value | `src/features/filter/filterFns.ts` | `matchNumber` | 2 | ☐ todo |
| `matchSet` | value | `src/features/filter/filterFns.ts` | `matchSet` | 2 | ☐ todo |
| `matchText` | value | `src/features/filter/filterFns.ts` | `matchText` | 2 | ☐ todo |
| `memoryStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `memoryStorageAdapter` | 2 | ☐ todo |
| `MigrateFn` | type | `src/features/persistence/config.ts` | `MigrateFn` | 2 | ☐ todo |
| `noopStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `noopStorageAdapter` | 2 | ☐ todo |
| `NumberFilterOp` | type | `src/features/filter/filterFns.ts` | `NumberFilterOp` | 2 | ☐ todo |
| `NumberFilterValue` | type | `src/features/filter/filterFns.ts` | `NumberFilterValue` | 2 | ☐ todo |
| `PaginationState` | type | `src/types.ts` | `PaginationState` | 2 | ☐ todo |
| `parseTsv` | value | `src/features/range/clipboard.ts` | `parseTsv` | 2 | ☐ todo |
| `PinSide` | type | `src/types.ts` | `PinSide` | 2 | ☐ todo |
| `RowDropEvent` | type | `src/types.ts` | `RowDropEvent` | 2 | ☐ todo |
| `RowSelectionApi` | type | `src/features/selection/useRowSelection.ts` | `RowSelectionApi` | 2 | ☐ todo |
| `selectAllAcrossPages` | value | `src/features/selection/useRowSelection.ts` | `selectAllAcrossPages` | 2 | ☐ todo |
| `SelectionMode` | type | `src/types.ts` | `SelectionMode` | 2 | ☐ todo |
| `SelectionState` | type | `src/types.ts` | `SelectionState` | 2 | ☐ todo |
| `ServerGroupsApi` | type | `src/publicTypes.ts` | `ServerGroupsApi` | 2 | ☐ todo |
| `ServerNode` | type | `src/features/grouping/serverGroups.ts` | `ServerNode` | 2 | ☐ todo |
| `sessionStorageAdapter` | value | `src/features/persistence/storageAdapters.ts` | `sessionStorageAdapter` | 2 | ☐ todo |
| `SetFilterValue` | type | `src/features/filter/filterFns.ts` | `SetFilterValue` | 2 | ☐ todo |
| `setRowsSelected` | value | `src/features/selection/useRowSelection.ts` | `setRowsSelected` | 2 | ☐ todo |
| `ShortcutLabel` | type | `src/features/i18n/locales/en.ts` | `ShortcutLabel` | 2 | ☐ todo |
| `SidebarOptions` | type | `src/types.ts` | `SidebarOptions` | 2 | ☐ todo |
| `SidebarTab` | type | `src/types.ts` | `SidebarTab` | 2 | ☐ todo |
| `SortItem` | type | `src/types.ts` | `SortItem` | 2 | ☐ todo |
| `StorageAdapter` | type | `src/types.ts` | `StorageAdapter` | 2 | ☐ todo |
| `TextFilterOp` | type | `src/features/filter/filterFns.ts` | `TextFilterOp` | 2 | ☐ todo |
| `TextFilterValue` | type | `src/features/filter/filterFns.ts` | `TextFilterValue` | 2 | ☐ todo |
| `ThemeInput` | type | `src/theme/tokens.ts` | `ThemeInput` | 2 | ☐ todo |
| `toCsv` | value | `src/features/export/exportCsv.ts` | `toCsv` | 2 | ☐ todo |
| `toDayKey` | value | `src/features/filter/filterFns.ts` | `toDayKey` | 2 | ☐ todo |
| `toggleRow` | value | `src/features/selection/useRowSelection.ts` | `toggleRow` | 2 | ☐ todo |
| `ToolbarControls` | type | `src/types.ts` | `ToolbarControls` | 2 | ☐ todo |
| `toText` | value | `src/features/filter/filterFns.ts` | `toText` | 2 | ☐ todo |
| `toTsv` | value | `src/features/range/clipboard.ts` | `toTsv` | 2 | ☐ todo |
| `TREE_COLUMN_ID` | value | `src/features/tree/treeData.ts` | `TREE_COLUMN_ID` | 2 | ☐ todo |
| `TreeDataCommonOptions` | type | `src/types.ts` | `TreeDataCommonOptions` | 2 | ☐ todo |
| `TreeDataOptions` | type | `src/types.ts` | `TreeDataOptions` | 2 | ☐ todo |
| `TreeState` | type | `src/features/tree/useTreeData.ts` | `TreeState` | 2 | ☐ todo |
| `UpdateOptions` | type | `src/features/persistence/useGridConfig.ts` | `UpdateOptions` | 2 | ☐ todo |
| `useDataGrid` | hook | `src/core/useDataGrid.ts` | `injectDataGrid` | 3 | ☐ todo |
| `UseDataGridOptions` | type | `src/core/useDataGrid.ts` | `InjectDataGridOptions` | 2 | ☐ todo |
| `ViewsApi` | type | `src/features/persistence/views.ts` | `ViewsApi` | 2 | ☐ todo |
| `ViewsState` | type | `src/types.ts` | `ViewsState` | 2 | ☐ todo |

### `@gridwise/react/react-query` → `@gridwise/angular/angular-query`

| React | Kind | Defined in | Angular | Phase | Status |
| --- | --- | --- | --- | --- | --- |
| `GridInfiniteQuery` | type | `src/reactQuery.ts` | `GridInfiniteQuery` | 4 | ☐ todo |
| `useGridInfiniteQuery` | hook | `src/reactQuery.ts` | `injectGridInfiniteQuery` | 3 | ☐ todo |
| `UseGridInfiniteQueryOptions` | type | `src/reactQuery.ts` | `InjectGridInfiniteQueryOptions` | 4 | ☐ todo |

## `DataGrid` props → inputs, outputs and templates

All Phase 4. React's names and defaults are kept; notification callbacks become outputs without `on`.

| Prop | Angular | Status |
| --- | --- | --- |
| `columns` (required) | `input.required` `columns` | ☐ todo |
| `data` | input `data` | ☐ todo |
| `fetchPage` | function input `fetchPage` | ☐ todo |
| `dataSource` | input `dataSource` | ☐ todo |
| `fetchAllForExport` | function input `fetchAllForExport` | ☐ todo |
| `getFilterOptions` | function input `getFilterOptions` | ☐ todo |
| `pageSize` | input `pageSize` | ☐ todo |
| `pagination` | input `pagination` | ☐ todo |
| `pageSizeOptions` | input `pageSizeOptions` | ☐ todo |
| `onPaginationChange` | output `paginationChange` | ☐ todo |
| `pinnedTopRows` | input `pinnedTopRows` | ☐ todo |
| `pinnedBottomRows` | input `pinnedBottomRows` | ☐ todo |
| `cellContextMenu` | input `cellContextMenu` | ☐ todo |
| `rowDrag` | input `rowDrag` | ☐ todo |
| `onRowDrop` | output `rowDrop` | ☐ todo |
| `canDropRow` | function input `canDropRow` | ☐ todo |
| `fillHandle` | input `fillHandle` | ☐ todo |
| `loadMoreThreshold` | input `loadMoreThreshold` | ☐ todo |
| `getRowId` (required) | `input.required` `getRowId` | ☐ todo |
| `manualSorting` | input `manualSorting` | ☐ todo |
| `manualFiltering` | input `manualFiltering` | ☐ todo |
| `rowHeight` | input `rowHeight` | ☐ todo |
| `dynamicRowHeight` | input `dynamicRowHeight` | ☐ todo |
| `overscan` | input `overscan` | ☐ todo |
| `columnOverscan` | input `columnOverscan` | ☐ todo |
| `height` | input `height` | ☐ todo |
| `fitColumns` | input `fitColumns` | ☐ todo |
| `defaultColumn` | input `defaultColumn` | ☐ todo |
| `selectionMode` | input `selectionMode` | ☐ todo |
| `checkboxSelection` | input `checkboxSelection` | ☐ todo |
| `isRowSelectable` | function input `isRowSelectable` | ☐ todo |
| `cellSelection` | input `cellSelection` | ☐ todo |
| `copyHeaders` | input `copyHeaders` | ☐ todo |
| `floatingFilters` | input `floatingFilters` | ☐ todo |
| `showToolbar` | input `showToolbar` | ☐ todo |
| `toolbarControls` | input `toolbarControls` | ☐ todo |
| `theme` | input `theme` | ☐ todo |
| `colorMode` | input `colorMode` | ☐ todo |
| `locale` | input `locale` | ☐ todo |
| `dir` | input `dir` | ☐ todo |
| `classNames` | input `classNames` | ☐ todo |
| `sidebar` | input `sidebar` | ☐ todo |
| `initialConfig` | input `initialConfig` | ☐ todo |
| `config` | input `config` (+ `configChange` output, so `[(config)]` works) | ☐ todo |
| `onConfigChange` | output `configChange` (`GridConfig`) + output `configChangeDetail` (`{config, change}`) | ☐ todo |
| `storage` | input `storage` | ☐ todo |
| `storageKey` | input `storageKey` | ☐ todo |
| `configVersion` | input `configVersion` | ☐ todo |
| `migrate` | function input `migrate` | ☐ todo |
| `views` | input `builtInViews` aliased `'views'` (the class's `views` is the `ViewsApi`) | ☐ todo |
| `hotkeys` | input `hotkeys` | ☐ todo |
| `onRowClick` | output `rowClick` | ☐ todo |
| `onRowDoubleClick` | output `rowDoubleClick` | ☐ todo |
| `onCellClick` | output `cellClick` | ☐ todo |
| `onCellContextMenu` | function input `onCellContextMenu` (setting it suppresses the native menu) | ☐ todo |
| `onSortChange` | output `sortChange` | ☐ todo |
| `onFilterChange` | output `filterChange` emitting `{filters, globalFilter}` | ☐ todo |
| `onColumnOrderChange` | output `columnOrderChange` emitting `{columnOrder, columnId}` | ☐ todo |
| `onColumnSizingChange` | output `columnSizingChange` | ☐ todo |
| `onColumnPinningChange` | output `columnPinningChange` | ☐ todo |
| `onColumnVisibilityChange` | output `columnVisibilityChange` | ☐ todo |
| `onSelectionChange` | output `selectionChange` emitting `{selection, selectedRows}` | ☐ todo |
| `onScrollEnd` | output `scrollEnd` | ☐ todo |
| `onExport` | output `export` | ☐ todo |
| `onRenderError` | output `renderError` | ☐ todo |
| `getContextMenuItems` | function input `getContextMenuItems` | ☐ todo |
| `emptyState` | input `emptyState: TemplateRef` or `<ng-template gwEmptyState>` | ☐ todo |
| `loadingState` | input `loadingState: TemplateRef` or `<ng-template gwLoadingState>` | ☐ todo |
| `errorState` | `<ng-template gwErrorState let-error let-retry="retry">` or `TemplateRef` input | ☐ todo |
| `toolbar` | `<ng-template gwToolbar let-defaultToolbar>` (place `defaultToolbar` with `ngTemplateOutlet`) | ☐ todo |
| `onCellEdit` | function input `onCellEdit` (returns a promise for async save) | ☐ todo |
| `onCellsEdit` | function input `onCellsEdit` (returns a promise for async save) | ☐ todo |
| `editMode` | input `editMode` | ☐ todo |
| `renderDetail` | `<ng-template gwDetail let-row>` or input `detailTemplate` | ☐ todo |
| `hasDetail` | function input `hasDetail` | ☐ todo |
| `detailHeight` | input `detailHeight` | ☐ todo |
| `detailExpandMode` | input `detailExpandMode` | ☐ todo |
| `onDetailExpandedChange` | output `detailExpandedChange` emitting `{row, expanded}` | ☐ todo |
| `showGroupPanel` | input `showGroupPanel` | ☐ todo |
| `groupPanelSize` | input `groupPanelSize` | ☐ todo |
| `groupPanelHeight` | input `groupPanelHeight` | ☐ todo |
| `showFooterTotals` | input `showFooterTotals` | ☐ todo |
| `fetchGroups` | function input `fetchGroups` | ☐ todo |
| `groupDefaultExpanded` | input `groupDefaultExpanded` | ☐ todo |
| `treeData` | input `treeData` | ☐ todo |
| `'aria-label'` | input `ariaLabel` aliased `'aria-label'` | ☐ todo |

## `DataGridRef` → `DataGrid` instance (`viewChild(DataGrid)`)

All Phase 4. `DataGrid implements DataGridRef<TData>`; getters read signals so app controls see state immediately.

| Member | Status |
| --- | --- |
| `getConfig` | ☐ todo |
| `setConfig` | ☐ todo |
| `resetConfig` | ☐ todo |
| `exportConfig` | ☐ todo |
| `importConfig` | ☐ todo |
| `undo` | ☐ todo |
| `redo` | ☐ todo |
| `canUndo` | ☐ todo |
| `canRedo` | ☐ todo |
| `getSelectedRows` | ☐ todo |
| `getSelectionState` | ☐ todo |
| `clearSelection` | ☐ todo |
| `selectAll` | ☐ todo |
| `exportData` | ☐ todo |
| `copySelection` | ☐ todo |
| `autosizeColumns` | ☐ todo |
| `sizeColumnsToFit` | ☐ todo |
| `setSearch` | ☐ todo |
| `openSidebar` | ☐ todo |
| `closeSidebar` | ☐ todo |
| `openShortcuts` | ☐ todo |
| `views` | ☐ todo |
| `setPagination` | ☐ todo |
| `scrollToRow` | ☐ todo |
| `refresh` | ☐ todo |
| `focus` | ☐ todo |
| `expandAll` | ☐ todo |
| `collapseAll` | ☐ todo |
| `setDetailExpanded` | ☐ todo |
| `startEditing` | ☐ todo |
| `stopEditing` | ☐ todo |

## Locale keys

`en.ts` and `GridLocale` are copied verbatim (Phase 2, drift-checked); every key must be used by the Angular UI exactly where React uses it (Phase 4).

| Group | Keys | Status |
| --- | --- | --- |
| `active…` (1) | `activeFilters` | ☐ todo |
| `align…` (3) | `alignLeft`, `alignCenter`, `alignRight` | ☐ todo |
| `alignment…` (1) | `alignment` | ☐ todo |
| `all…` (1) | `allRowsSelected` | ☐ todo |
| `apply…` (1) | `apply` | ☐ todo |
| `autosize…` (2) | `autosizeColumn`, `autosizeAll` | ☐ todo |
| `built…` (1) | `builtIn` | ☐ todo |
| `cancel…` (1) | `cancel` | ☐ todo |
| `cell…` (1) | `cellAlignment` | ☐ todo |
| `cells…` (2) | `cellsCleared`, `cellsFilled` | ☐ todo |
| `clear…` (5) | `clearSearch`, `clearSort`, `clearFilter`, `clearAllFilters`, `clearSelection` | ☐ todo |
| `close…` (1) | `close` | ☐ todo |
| `code…` (1) | `code` | ☐ todo |
| `collapse…` (2) | `collapseRow`, `collapseAll` | ☐ todo |
| `column…` (1) | `columnMenu` | ☐ todo |
| `columns…` (1) | `columns` | ☐ todo |
| `copy…` (3) | `copySuffix`, `copy`, `copyWithHeaders` | ☐ todo |
| `default…` (1) | `defaultView` | ☐ todo |
| `delete…` (1) | `deleteView` | ☐ todo |
| `density…` (4) | `density`, `densityCompact`, `densityStandard`, `densityComfortable` | ☐ todo |
| `detail…` (2) | `detailColumn`, `detailPanel` | ☐ todo |
| `drag…` (1) | `dragColumn` | ☐ todo |
| `duplicate…` (1) | `duplicateView` | ☐ todo |
| `edit…` (5) | `edit`, `editCell`, `editSaving`, `editSaveFailed`, `editInvalid` | ☐ todo |
| `end…` (1) | `endOfData` | ☐ todo |
| `error…` (1) | `error` | ☐ todo |
| `expand…` (2) | `expandRow`, `expandAll` | ☐ todo |
| `export…` (8) | `export`, `exportCsv`, `exportExcel`, `exportScope`, `exportScopeSelected`, `exportScopeLoaded`, `exportScopeAll`, `exportProgress` | ☐ todo |
| `filter…` (26) | `filter`, `filterContains`, `filterNotContains`, `filterEquals`, `filterStartsWith`, `filterEndsWith`, `filterBlank`, `filterNotBlank`, `filterNotEquals`, `filterLessThan`, `filterLessThanOrEqual`, `filterGreaterThan`, `filterGreaterThanOrEqual`, `filterBetween`, `filterOn`, `filterBefore`, `filterAfter`, `filterToday`, `filterLast7Days`, `filterThisMonth`, `filterValue`, `filterValueTo`, `filterOperator`, `filterSearchValues`, `filterSelectAll`, `filterByValue` | ☐ todo |
| `filters…` (1) | `filters` | ☐ todo |
| `first…` (1) | `firstPage` | ☐ todo |
| `grid…` (1) | `grid` | ☐ todo |
| `group…` (14) | `groupBy`, `groupPanelPlaceholder`, `groupRowCount`, `groupBlank`, `groupLoadError`, `groupByColumn`, `groupChipRoleDescription`, `groupChipInstructions`, `groupChipPickedUp`, `groupChipMoved`, `groupChipOutside`, `groupChipDropped`, `groupChipRemoved`, `groupChipCancelled` | ☐ todo |
| `header…` (1) | `headerAlignment` | ☐ todo |
| `hide…` (1) | `hideColumn` | ☐ todo |
| `invalid…` (1) | `invalidValue` | ☐ todo |
| `last…` (1) | `lastPage` | ☐ todo |
| `loading…` (2) | `loading`, `loadingMore` | ☐ todo |
| `move…` (2) | `moveGroupUp`, `moveGroupDown` | ☐ todo |
| `new…` (1) | `newViewName` | ☐ todo |
| `next…` (1) | `nextPage` | ☐ todo |
| `no…` (4) | `noRows`, `noRowsFiltered`, `noFilterableColumns`, `noView` | ☐ todo |
| `page…` (2) | `pageStatus`, `pageRange` | ☐ todo |
| `pagination…` (1) | `pagination` | ☐ todo |
| `paste…` (1) | `pasteSkipped` | ☐ todo |
| `pin…` (3) | `pinLeft`, `pinRight`, `pin` | ☐ todo |
| `previous…` (1) | `previousPage` | ☐ todo |
| `redo…` (1) | `redo` | ☐ todo |
| `rename…` (1) | `renameView` | ☐ todo |
| `render…` (1) | `renderError` | ☐ todo |
| `reset…` (3) | `resetColumn`, `resetColumns`, `reset` | ☐ todo |
| `resize…` (1) | `resizeColumn` | ☐ todo |
| `retry…` (1) | `retry` | ☐ todo |
| `row…` (7) | `rowDragHandle`, `rowDragStart`, `rowDragOver`, `rowDrop`, `rowDragCancel`, `rowGroups`, `rowGroupsEmpty` | ☐ todo |
| `rows…` (3) | `rowsCount`, `rowsSelected`, `rowsPerPage` | ☐ todo |
| `save…` (2) | `saveView`, `saveAsNewView` | ☐ todo |
| `search…` (3) | `search`, `searchPlaceholder`, `searchColumns` | ☐ todo |
| `select…` (3) | `selectRow`, `selectAllRows`, `selectAllAcrossPages` | ☐ todo |
| `server…` (1) | `serverCursorStuck` | ☐ todo |
| `set…` (1) | `setDefaultView` | ☐ todo |
| `shortcut…` (1) | `shortcutLabels` | ☐ todo |
| `shortcuts…` (2) | `shortcuts`, `shortcutsTitle` | ☐ todo |
| `show…` (1) | `showColumn` | ☐ todo |
| `size…` (1) | `sizeColumnsToFit` | ☐ todo |
| `sort…` (2) | `sortAscending`, `sortDescending` | ☐ todo |
| `toggle…` (1) | `toggleSidebar` | ☐ todo |
| `total…` (1) | `total` | ☐ todo |
| `tree…` (1) | `treeColumn` | ☐ todo |
| `undo…` (1) | `undo` | ☐ todo |
| `ungroup…` (1) | `ungroup` | ☐ todo |
| `unpin…` (1) | `unpin` | ☐ todo |
| `view…` (2) | `viewName`, `viewModified` | ☐ todo |
| `views…` (1) | `views` | ☐ todo |

## Tests

Every React test has an Angular twin with the same name and assertions.

| React | `it`/`test` | Angular twin | Phase | Status |
| --- | --- | --- | --- | --- |
| `tests/unit/clipboard.test.ts` | 27 | `projects/datagrid/tests/unit/clipboard.spec.ts` | 2 | ☐ todo |
| `tests/unit/columnTree.test.ts` | 58 | `projects/datagrid/tests/unit/columnTree.spec.ts` | 2 | ☐ todo |
| `tests/unit/columns.test.ts` | 21 | `projects/datagrid/tests/unit/columns.spec.ts` | 2 | ☐ todo |
| `tests/unit/config.test.ts` | 35 | `projects/datagrid/tests/unit/config.spec.ts` | 2 | ☐ todo |
| `tests/unit/describeFilter.test.ts` | 1 | `projects/datagrid/tests/unit/describeFilter.spec.ts` | 2 | ☐ todo |
| `tests/unit/dropSlots.test.ts` | 8 | `projects/datagrid/tests/unit/dropSlots.spec.ts` | 2 | ☐ todo |
| `tests/unit/editOverlay.test.ts` | 3 | `projects/datagrid/tests/unit/editOverlay.spec.ts` | 2 | ☐ todo |
| `tests/unit/editParse.test.ts` | 16 | `projects/datagrid/tests/unit/editParse.spec.ts` | 2 | ☐ todo |
| `tests/unit/editingSurface.test.ts` | 2 | `projects/datagrid/tests/unit/editingSurface.spec.ts` | 2 | ☐ todo |
| `tests/unit/export.test.ts` | 28 | `projects/datagrid/tests/unit/export.spec.ts` | 2 | ☐ todo |
| `tests/unit/filterFns.test.ts` | 42 | `projects/datagrid/tests/unit/filterFns.spec.ts` | 2 | ☐ todo |
| `tests/unit/groupInsertIndex.test.ts` | 6 | `projects/datagrid/tests/unit/groupInsertIndex.spec.ts` | 2 | ☐ todo |
| `tests/unit/locale.test.ts` | 2 | `projects/datagrid/tests/unit/locale.spec.ts` | 2 | ☐ todo |
| `tests/unit/misc.test.ts` | 35 | `projects/datagrid/tests/unit/misc.spec.ts` | 2 | ☐ todo |
| `tests/unit/pastePlan.test.ts` | 4 | `projects/datagrid/tests/unit/pastePlan.spec.ts` | 2 | ☐ todo |
| `tests/unit/planFill.test.ts` | 9 | `projects/datagrid/tests/unit/planFill.spec.ts` | 2 | ☐ todo |
| `tests/unit/publicSurface.test.ts` | 3 | `projects/datagrid/tests/unit/publicSurface.spec.ts` | 2 | ☐ todo |
| `tests/unit/publicTypes.test.ts` | 9 | `projects/datagrid/tests/unit/publicTypes.spec.ts` | 2 | ☐ todo |
| `tests/unit/selection.test.ts` | 20 | `projects/datagrid/tests/unit/selection.spec.ts` | 2 | ☐ todo |
| `tests/unit/selectionPerf.test.ts` | 1 | `projects/datagrid/tests/unit/selectionPerf.spec.ts` | 2 | ☐ todo |
| `tests/unit/serverGroups.test.ts` | 7 | `projects/datagrid/tests/unit/serverGroups.spec.ts` | 2 | ☐ todo |
| `tests/unit/treeData.test.ts` | 18 | `projects/datagrid/tests/unit/treeData.spec.ts` | 2 | ☐ todo |
| `tests/unit/useGridConfig.test.ts` | 31 | `projects/datagrid/tests/unit/useGridConfig.spec.ts` | 3 | ☐ todo |
| `tests/unit/useInfiniteRows.test.ts` | 23 | `projects/datagrid/tests/unit/useInfiniteRows.spec.ts` | 3 | ☐ todo |
| `tests/unit/views.test.ts` | 31 | `projects/datagrid/tests/unit/views.spec.ts` | 2 | ☐ todo |
| `tests/components/ApiRenames.test.tsx` | 11 | `projects/datagrid/tests/components/ApiRenames.spec.ts` | 4 | ☐ todo |
| `tests/components/CellEditing.test.tsx` | 25 | `projects/datagrid/tests/components/CellEditing.spec.ts` | 4 | ☐ todo |
| `tests/components/CellMenu.test.tsx` | 11 | `projects/datagrid/tests/components/CellMenu.spec.ts` | 4 | ☐ todo |
| `tests/components/ClassNames.test.tsx` | 2 | `projects/datagrid/tests/components/ClassNames.spec.ts` | 4 | ☐ todo |
| `tests/components/ColumnColors.test.tsx` | 5 | `projects/datagrid/tests/components/ColumnColors.spec.ts` | 4 | ☐ todo |
| `tests/components/DataGrid.test.tsx` | 3 | `projects/datagrid/tests/components/DataGrid.spec.ts` | 4 | ☐ todo |
| `tests/components/DataGridBehaviour.test.tsx` | 25 | `projects/datagrid/tests/components/DataGridBehaviour.spec.ts` | 4 | ☐ todo |
| `tests/components/EditUndo.test.tsx` | 11 | `projects/datagrid/tests/components/EditUndo.spec.ts` | 4 | ☐ todo |
| `tests/components/EditingCore.test.tsx` | 19 | `projects/datagrid/tests/components/EditingCore.spec.ts` | 4 | ☐ todo |
| `tests/components/EditingDataModes.test.tsx` | 6 | `projects/datagrid/tests/components/EditingDataModes.spec.ts` | 4 | ☐ todo |
| `tests/components/EditingReviewFixes.test.tsx` | 9 | `projects/datagrid/tests/components/EditingReviewFixes.spec.ts` | 4 | ☐ todo |
| `tests/components/ExternalControls.test.tsx` | 8 | `projects/datagrid/tests/components/ExternalControls.spec.ts` | 4 | ☐ todo |
| `tests/components/FillHandle.test.tsx` | 18 | `projects/datagrid/tests/components/FillHandle.spec.ts` | 4 | ☐ todo |
| `tests/components/FitColumns.test.tsx` | 7 | `projects/datagrid/tests/components/FitColumns.spec.ts` | 4 | ☐ todo |
| `tests/components/HeadlessHistory.test.tsx` | 3 | `projects/datagrid/tests/components/HeadlessHistory.spec.ts` | 4 | ☐ todo |
| `tests/components/InfiniteCursor.test.tsx` | 1 | `projects/datagrid/tests/components/InfiniteCursor.spec.ts` | 4 | ☐ todo |
| `tests/components/MasterDetail.test.tsx` | 26 | `projects/datagrid/tests/components/MasterDetail.spec.ts` | 4 | ☐ todo |
| `tests/components/NumberDateFilters.test.tsx` | 3 | `projects/datagrid/tests/components/NumberDateFilters.spec.ts` | 4 | ☐ todo |
| `tests/components/Pagination.test.tsx` | 25 | `projects/datagrid/tests/components/Pagination.spec.ts` | 4 | ☐ todo |
| `tests/components/PasteClear.test.tsx` | 8 | `projects/datagrid/tests/components/PasteClear.spec.ts` | 4 | ☐ todo |
| `tests/components/PinnedRows.test.tsx` | 7 | `projects/datagrid/tests/components/PinnedRows.spec.ts` | 4 | ☐ todo |
| `tests/components/ReactQueryAdapter.test.tsx` | 1 | `projects/datagrid/tests/components/ReactQueryAdapter.spec.ts` | 4 | ☐ todo |
| `tests/components/RowDrag.test.tsx` | 22 | `projects/datagrid/tests/components/RowDrag.spec.ts` | 4 | ☐ todo |
| `tests/components/RowEditing.test.tsx` | 11 | `projects/datagrid/tests/components/RowEditing.spec.ts` | 4 | ☐ todo |
| `tests/components/RowGrouping.test.tsx` | 26 | `projects/datagrid/tests/components/RowGrouping.spec.ts` | 4 | ☐ todo |
| `tests/components/ServerGrouping.test.tsx` | 36 | `projects/datagrid/tests/components/ServerGrouping.spec.ts` | 4 | ☐ todo |
| `tests/components/SidebarTabs.test.tsx` | 18 | `projects/datagrid/tests/components/SidebarTabs.spec.ts` | 4 | ☐ todo |
| `tests/components/ToolbarControls.test.tsx` | 5 | `projects/datagrid/tests/components/ToolbarControls.spec.ts` | 4 | ☐ todo |
| `tests/components/TreeData.test.tsx` | 9 | `projects/datagrid/tests/components/TreeData.spec.ts` | 4 | ☐ todo |
| `tests/components/ViewsPanel.test.tsx` | 8 | `projects/datagrid/tests/components/ViewsPanel.spec.ts` | 4 | ☐ todo |
| `tests/ssr/ssr.test.tsx` | 5 | `projects/datagrid/tests/ssr/ssr.spec.ts` | 4 | ☐ todo |

## Playwright specs

| React | Tests | Angular | Phase | Status |
| --- | --- | --- | --- | --- |
| `e2e/a11y.spec.ts` | 2 | `e2e/a11y.spec.ts` | 5 | ☐ todo |
| `e2e/brand.spec.ts` | 7 | `e2e/brand.spec.ts` | 5 | ☐ todo |
| `e2e/cell-menu.spec.ts` | 2 | `e2e/cell-menu.spec.ts` | 5 | ☐ todo |
| `e2e/column-colors.spec.ts` | 2 | `e2e/column-colors.spec.ts` | 5 | ☐ todo |
| `e2e/editing.spec.ts` | 5 | `e2e/editing.spec.ts` | 5 | ☐ todo |
| `e2e/external-controls.spec.ts` | 3 | `e2e/external-controls.spec.ts` | 5 | ☐ todo |
| `e2e/fill-handle.spec.ts` | 2 | `e2e/fill-handle.spec.ts` | 5 | ☐ todo |
| `e2e/fit-columns.spec.ts` | 1 | `e2e/fit-columns.spec.ts` | 5 | ☐ todo |
| `e2e/grid.spec.ts` | 17 | `e2e/grid.spec.ts` | 5 | ☐ todo |
| `e2e/grouping.spec.ts` | 7 | `e2e/grouping.spec.ts` | 5 | ☐ todo |
| `e2e/header.spec.ts` | 2 | `e2e/header.spec.ts` | 5 | ☐ todo |
| `e2e/install.spec.ts` | 2 | `e2e/install.spec.ts` | 5 | ☐ todo |
| `e2e/landing.spec.ts` | 10 | `e2e/landing.spec.ts` | 5 | ☐ todo |
| `e2e/master-detail.spec.ts` | 5 | `e2e/master-detail.spec.ts` | 5 | ☐ todo |
| `e2e/overview.spec.ts` | 5 | `e2e/overview.spec.ts` | 5 | ☐ todo |
| `e2e/pagination.spec.ts` | 3 | `e2e/pagination.spec.ts` | 5 | ☐ todo |
| `e2e/pinned-rows.spec.ts` | 3 | `e2e/pinned-rows.spec.ts` | 5 | ☐ todo |
| `e2e/row-drag.spec.ts` | 4 | `e2e/row-drag.spec.ts` | 5 | ☐ todo |
| `e2e/sidebar-strip.spec.ts` | 2 | `e2e/sidebar-strip.spec.ts` | 5 | ☐ todo |
| `e2e/tree.spec.ts` | 3 | `e2e/tree.spec.ts` | 5 | ☐ todo |
| `e2e/views.spec.ts` | 1 | `e2e/views.spec.ts` | 5 | ☐ todo |
| `e2e/visual.spec.ts` | 1 | `e2e/visual.spec.ts` | 5 | ☐ todo |

Phase 1 adds Angular-only specs: `e2e/docs-shell.spec.ts`, `e2e/repro-template.spec.ts`, and the throwaway `e2e/spike-cdk-drag.spec.ts`.

## Docs examples

| React | Angular | Phase | Status |
| --- | --- | --- | --- |
| `apps/docs/src/examples/Alignment.tsx` | `projects/docs/src/app/examples/alignment.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ApiStorage.tsx` | `projects/docs/src/app/examples/api-storage.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/BasicGrid.tsx` | `projects/docs/src/app/examples/basic-grid.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/CellEditing.tsx` | `projects/docs/src/app/examples/cell-editing.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/CellMenu.tsx` | `projects/docs/src/app/examples/cell-menu.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/CellRange.tsx` | `projects/docs/src/app/examples/cell-range.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ColumnColors.tsx` | `projects/docs/src/app/examples/column-colors.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ControlledConfig.tsx` | `projects/docs/src/app/examples/controlled-config.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/CustomEditor.tsx` | `projects/docs/src/app/examples/custom-editor.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/CustomTheme.tsx` | `projects/docs/src/app/examples/custom-theme.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/DragAndDrop.tsx` | `projects/docs/src/app/examples/drag-and-drop.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/EmptyLoading.tsx` | `projects/docs/src/app/examples/empty-loading.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ErrorHandling.tsx` | `projects/docs/src/app/examples/error-handling.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Export.tsx` | `projects/docs/src/app/examples/export.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ExportAll.tsx` | `projects/docs/src/app/examples/export-all.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ExternalControls.tsx` | `projects/docs/src/app/examples/external-controls.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/FillHandle.tsx` | `projects/docs/src/app/examples/fill-handle.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Filtering.tsx` | `projects/docs/src/app/examples/filtering.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/FitColumns.tsx` | `projects/docs/src/app/examples/fit-columns.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/GroupPanelSizes.tsx` | `projects/docs/src/app/examples/group-panel-sizes.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/GroupedColumns.tsx` | `projects/docs/src/app/examples/grouped-columns.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/HeaderMenu.tsx` | `projects/docs/src/app/examples/header-menu.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Headless.tsx` | `projects/docs/src/app/examples/headless.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Hotkeys.tsx` | `projects/docs/src/app/examples/hotkeys.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/I18nRtl.tsx` | `projects/docs/src/app/examples/i18n-rtl.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/InfiniteReactQuery.tsx` | `projects/docs/src/app/examples/infinite-react-query.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/InfiniteScroll.tsx` | `projects/docs/src/app/examples/infinite-scroll.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/KitchenSink.tsx` | `projects/docs/src/app/examples/kitchen-sink.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/KitchenSinkServer.tsx` | `projects/docs/src/app/examples/kitchen-sink-server.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/MasterDetail.tsx` | `projects/docs/src/app/examples/master-detail.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/MasterDetailForm.tsx` | `projects/docs/src/app/examples/master-detail-form.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/MasterDetailSingle.tsx` | `projects/docs/src/app/examples/master-detail-single.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/MultiSort.tsx` | `projects/docs/src/app/examples/multi-sort.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Pagination.tsx` | `projects/docs/src/app/examples/pagination.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/PerfBench.tsx` | `projects/docs/src/app/examples/perf-bench.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Persistence.tsx` | `projects/docs/src/app/examples/persistence.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/PinnedRows.tsx` | `projects/docs/src/app/examples/pinned-rows.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Pinning.tsx` | `projects/docs/src/app/examples/pinning.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Playground.tsx` | `projects/docs/src/app/examples/playground.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/QuickStart.tsx` | `projects/docs/src/app/examples/quick-start.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Resizing.tsx` | `projects/docs/src/app/examples/resizing.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/RowDrag.tsx` | `projects/docs/src/app/examples/row-drag.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/RowEditing.tsx` | `projects/docs/src/app/examples/row-editing.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/RowGroupingGrid.tsx` | `projects/docs/src/app/examples/row-grouping-grid.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/RowSelection.tsx` | `projects/docs/src/app/examples/row-selection.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/SavedViews.tsx` | `projects/docs/src/app/examples/saved-views.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/SelectAcrossPages.tsx` | `projects/docs/src/app/examples/select-across-pages.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ServerFilters.tsx` | `projects/docs/src/app/examples/server-filters.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ServerGroupingGrid.tsx` | `projects/docs/src/app/examples/server-grouping-grid.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ServerPagination.tsx` | `projects/docs/src/app/examples/server-pagination.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Sidebar.tsx` | `projects/docs/src/app/examples/sidebar.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/SpreadsheetEditing.tsx` | `projects/docs/src/app/examples/spreadsheet-editing.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Theming.tsx` | `projects/docs/src/app/examples/theming.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/ToolbarControls.tsx` | `projects/docs/src/app/examples/toolbar-controls.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/TourCustom.tsx` | `projects/docs/src/app/examples/tour-custom.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/TourTree.tsx` | `projects/docs/src/app/examples/tour-tree.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/TreeData.tsx` | `projects/docs/src/app/examples/tree-data.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/TreeDataOrgChart.tsx` | `projects/docs/src/app/examples/tree-data-org-chart.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/TreeRowDrag.tsx` | `projects/docs/src/app/examples/tree-row-drag.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/UrlState.tsx` | `projects/docs/src/app/examples/url-state.ts` | 5 | ☐ todo |
| `apps/docs/src/examples/Virtualization.tsx` | `projects/docs/src/app/examples/virtualization.ts` | 5 | ☐ todo |

Shared example helpers (`columns.ts`, `mockApi.ts`, `toolbar.ts`) are ported with the first example that needs them.

## Docs pages

| React | Angular | Phase | Status |
| --- | --- | --- | --- |
| `apps/docs/src/pages/advanced/cell-editing.mdx` | `projects/docs/src/pages/advanced/cell-editing.md` | 5 | ☐ todo |
| `apps/docs/src/pages/advanced/fill-handle.mdx` | `projects/docs/src/pages/advanced/fill-handle.md` | 5 | ☐ todo |
| `apps/docs/src/pages/advanced/master-detail.mdx` | `projects/docs/src/pages/advanced/master-detail.md` | 5 | ☐ todo |
| `apps/docs/src/pages/advanced/row-grouping.mdx` | `projects/docs/src/pages/advanced/row-grouping.md` | 5 | ☐ todo |
| `apps/docs/src/pages/api/column-def.mdx` | `projects/docs/src/pages/api/column-def.md` | 5 | ☐ todo |
| `apps/docs/src/pages/api/config.mdx` | `projects/docs/src/pages/api/config.md` | 5 | ☐ todo |
| `apps/docs/src/pages/api/events.mdx` | `projects/docs/src/pages/api/events.md` | 5 | ☐ todo |
| `apps/docs/src/pages/api/props.mdx` | `projects/docs/src/pages/api/props.md` | 5 | ☐ todo |
| `apps/docs/src/pages/api/ref.mdx` | `projects/docs/src/pages/api/ref.md` | 5 | ☐ todo |
| `apps/docs/src/pages/api/storage.mdx` | `projects/docs/src/pages/api/storage.md` | 5 | ☐ todo |
| `apps/docs/src/pages/changelog.mdx` | `projects/docs/src/pages/changelog.md` | 5 | ☐ todo |
| `apps/docs/src/pages/contributing.mdx` | `projects/docs/src/pages/contributing.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/alignment.mdx` | `projects/docs/src/pages/features/alignment.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/cell-range.mdx` | `projects/docs/src/pages/features/cell-range.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/column-colors.mdx` | `projects/docs/src/pages/features/column-colors.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/drag-and-drop.mdx` | `projects/docs/src/pages/features/drag-and-drop.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/error-handling.mdx` | `projects/docs/src/pages/features/error-handling.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/export.mdx` | `projects/docs/src/pages/features/export.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/external-controls.mdx` | `projects/docs/src/pages/features/external-controls.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/filtering.mdx` | `projects/docs/src/pages/features/filtering.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/grouped-columns.mdx` | `projects/docs/src/pages/features/grouped-columns.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/header-menu.mdx` | `projects/docs/src/pages/features/header-menu.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/i18n-rtl.mdx` | `projects/docs/src/pages/features/i18n-rtl.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/infinite-scroll.mdx` | `projects/docs/src/pages/features/infinite-scroll.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/pagination.mdx` | `projects/docs/src/pages/features/pagination.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/persistence.mdx` | `projects/docs/src/pages/features/persistence.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/pinned-rows.mdx` | `projects/docs/src/pages/features/pinned-rows.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/pinning.mdx` | `projects/docs/src/pages/features/pinning.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/resizing.mdx` | `projects/docs/src/pages/features/resizing.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/row-drag.mdx` | `projects/docs/src/pages/features/row-drag.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/row-selection.mdx` | `projects/docs/src/pages/features/row-selection.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/saved-views.mdx` | `projects/docs/src/pages/features/saved-views.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/sidebar.mdx` | `projects/docs/src/pages/features/sidebar.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/sorting.mdx` | `projects/docs/src/pages/features/sorting.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/toolbar.mdx` | `projects/docs/src/pages/features/toolbar.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/tree-data.mdx` | `projects/docs/src/pages/features/tree-data.md` | 5 | ☐ todo |
| `apps/docs/src/pages/features/virtualization.mdx` | `projects/docs/src/pages/features/virtualization.md` | 5 | ☐ todo |
| `apps/docs/src/pages/getting-started.mdx` | `projects/docs/src/pages/getting-started.md` | 1 | ◐ in progress (examples pending) |
| `apps/docs/src/pages/headless.mdx` | `projects/docs/src/pages/headless.md` | 5 | ☐ todo |
| `apps/docs/src/pages/hotkeys.mdx` | `projects/docs/src/pages/hotkeys.md` | 5 | ☐ todo |
| `apps/docs/src/pages/index.mdx` | `projects/docs/src/pages/index.md` | 5 | ☐ todo |
| `apps/docs/src/pages/performance.mdx` | `projects/docs/src/pages/performance.md` | 5 | ☐ todo |
| `apps/docs/src/pages/playground.mdx` | `projects/docs/src/pages/playground.md` | 5 | ☐ todo |
| `apps/docs/src/pages/recipes.mdx` | `projects/docs/src/pages/recipes.md` | 5 | ☐ todo |
| `apps/docs/src/pages/theming.mdx` | `projects/docs/src/pages/theming.md` | 5 | ☐ todo |
| `apps/docs/src/pages/versioning.mdx` | `projects/docs/src/pages/versioning.md` | 5 | ☐ todo |
