---
'@gridwise/angular': minor
---

Add the `<gw-data-grid>` component: header, virtual body, row grouping with footer totals, the selection column, status bars, loading, empty and error states (`gwEmptyState`, `gwLoadingState`, `gwErrorState` templates), the `DataGridRef` methods on the component, and `DataGridThemeProvider` / `provideDataGridTheme`. Server rendering no longer starts `fetchPage` or `fetchGroups` requests or emits `scrollEnd`.
