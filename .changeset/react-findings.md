---
'@gridwise/angular': minor
---

- `density` on `<gw-data-grid-theme>` and `provideDataGridTheme` now works: it is the density each grid below it starts with. A grid's own `initialConfig`, a saved layout and the user's choice win over it. If you pass `density` today, your grids change to it.
- `@gridwise/angular/headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions. They were exported as types only, so they couldn't be called.
- Muted text in the default theme is easier to read on hovered and selected rows: it now meets WCAG AA (4.5:1) there. Comes with `@gridwise/core` 0.10.1.
