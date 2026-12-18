# Phase 4a: DataGrid shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `<gw-data-grid>` renders React's grid (header rows, a virtualized body with group rows, the selection column, overlays, the status footer and footer totals). It takes React's props as inputs and outputs, and it is the ref, implementing `DataGridRef`. It is exported with `DataGridThemeProvider` and renders on the server.

**Architecture:** One standalone OnPush component per React component, in the same paths (`.tsx` → `.ts`). Each component reads the shared state from the `GRID_UI` token, which `DataGrid` provides. The token is the counterpart of React's `GridUiContext`: values become signals, refs become element signals. React's UI hooks become `inject*` functions (`patch` in the drift check). Components are rewritten for Angular, so they are `exempt` with that reason, but their markup and Tailwind classes match React's 1:1 (spec §5.4, visual baselines).

**Tech Stack:** Angular 22 (signals, `input()`/`output()`, `@if`/`@for`), `@tanstack/angular-table` (`FlexRender`), `@tanstack/angular-virtual` (`injectVirtualizer`), `@angular/platform-server` (SSR test), Vitest + Testing Library Angular.

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md` (§5.3 API mapping, §5.4 Angular answers, §6 phase 4)

### Phase 4 split

Phase 4 ships as five sub-phases. Each gets its own plan, branch and PR, stacked on the previous one; each is testable on its own.

| Sub-phase | Ports | React test twins |
| --- | --- | --- |
| **4a (this plan)** | DataGrid shell, header (label, sort, resize, colours), virtual body, cells, group rows, footer totals, selection column, overlays, announcer, theme provider, ref API, SSR | DataGrid, ColumnColors, HeadlessHistory, InfiniteCursor, publicSurface, ssr |
| 4b | Keyboard and hotkeys, clipboard, export, header menu, filters (column, floating, set/number/date/text), global search, toolbar, sidebar (columns, filters, row groups, views), shortcuts dialog, column drag and drop | DataGridBehaviour, ExternalControls, ToolbarControls, SidebarTabs, ViewsPanel, NumberDateFilters, ClassNames, FitColumns, ApiRenames |
| 4c | Group panel, tree rows, master-detail, pinned rows, pager, row drag | RowGrouping, ServerGrouping, TreeData, MasterDetail, PinnedRows, Pagination, RowDrag |
| 4d | Cell editor, row editing, fill handle, cell menu, paste and clear | CellEditing, RowEditing, EditUndo, EditingDataModes, EditingReviewFixes, FillHandle, PasteClear, CellMenu |
| 4e | `./angular-query` (`injectGridInfiniteQuery`), `ng add` schematic | ReactQueryAdapter |

## Global Constraints

- Selector prefix `gw`; component class `DataGrid`, selector `gw-data-grid`, generic `DataGrid<TData extends RowData>`.
- Props become signal `input()`s with React's names and defaults; `columns` and `getRowId` are `input.required`. React's defaults: `selectionMode = 'none'`, `checkboxSelection = selectionMode === 'multiple'`, `overscan = 8`, `columnOverscan = 2`, `loadMoreThreshold = 10`, `floatingFilters = false`, `showToolbar = true`, `copyHeaders = false`, `classNames = {}`, `height = 480`.
- The 17 notification callbacks become `output()`s named without `on` (§5.3). Multi-argument callbacks emit one object whose fields are React's parameter names: `filterChange {filters, globalFilter}`, `selectionChange {selection, selectedRows}`, `columnOrderChange {columnOrder, columnId}`, `detailExpandedChange {row, expanded}`, `columnPinningChange {columnPinning, columnIds, side}`, `rowClick {row, event}`, `rowDoubleClick {row, event}`. `config` is an input, with outputs `configChange` (`GridConfig`, so `[(config)]` works) and `configChangeDetail` (`{config, change}`).
- Function inputs keep React's names: `onCellEdit`, `onCellsEdit`, `onCellContextMenu`, `getContextMenuItems`, `canDropRow`, `isRowSelectable`, `hasDetail`, `fetchPage`, `fetchGroups`, `fetchAllForExport`, `getFilterOptions`, `migrate`.
- `views` input: `builtInViews = input<GridView[]>([], { alias: 'views' })`. The public `views` property is the live `ViewsApi` (§5.4).
- Template props are `TemplateRef` inputs plus content templates (§5.3). 4a covers `<ng-template gwEmptyState>`, `<ng-template gwLoadingState>` and `<ng-template gwErrorState let-error let-retry="retry">`; an input wins over a content template.
- Cell render errors: the grid catches errors from `cell` functions, accessors and `flexRenderComponent` creation, shows `locale.renderError` and emits `renderError` (§5.4).
- All components are OnPush and signal-driven. The suite runs zoneless, plus one Zone.js smoke test (§5.4). Browser-only code goes through `afterNextRender` / `isPlatformBrowser`.
- Markup, ARIA, `data-*` attributes and Tailwind classes match React's components exactly.
- Size budget rule: raise a limit only by the measured amount, rounded up to the next whole kB, plus 1 kB, and record it in DECISIONS.
- CLAUDE.md rules apply, especially 1 (public API), 6 (TDD), 9 (React at the pin only) and 10 (official adapters).

## Review Focus

1. **New inputs after the first render.** Replacing `data`, `columns`, `theme` or `height` must re-render like a React re-render. Pinned by ColumnColors "cell colours follow new data" and by Task 3's "a new columns input replaces the headers".
2. **TData inference in a typed template.** `<gw-data-grid [columns]="cols" [data]="people" [getRowId]="id" (rowClick)="open($event.row)">` must infer `TData` under `strictTemplates`. Pinned in Task 6 by a compile-only host component in `DataGridTypes.spec.ts`, which `pnpm typecheck` builds.
3. **Destroy mid-fetch.** Destroying the grid while `fetchPage` is pending, or after a `ResizeObserver`/`requestAnimationFrame` callback was scheduled, must not throw or write state. Pinned in Task 5: "destroying the grid during a fetch logs no error".
4. **Host attributes.** `aria-label` given to `<gw-data-grid>` names the grid element, not the host; the host carries no `role` and no duplicate label. Pinned in Task 3.
5. **Zone.js apps.** The same grid renders and updates under `provideZoneChangeDetection()`. Pinned in Task 6's Zone.js smoke test.

---

### Task 1: UI inject functions, theme provider and the grid UI context

**Files:**
- Modify (`patch`): `features/virtual/useGridVirtualizer.ts` (`injectGridVirtualizer`), `features/pinnedRows/useStickyStacks.ts` (`injectStickyStacks`), `features/grouping/useRowGrouping.ts` (`injectRowGrouping`). Copy each React file with `scripts` cp, then port it.
- Create: `theme/ThemeProvider.ts`, exempt "rewritten for Angular: directive + provider".
- Modify: `components/GridContext.ts` (members below).
- Test (Angular-only): `tests/unit/themeProvider.spec.ts`.

**Interfaces:**
- Produces:
  - `injectGridVirtualizer(options: () => GridVirtualizerOptions): { rowVirtualizer: AngularVirtualizer<HTMLDivElement, HTMLDivElement>; columnVirtualizer: AngularVirtualizer<HTMLDivElement, HTMLDivElement> }`. `GridVirtualizerOptions` is React's with `scrollRef` replaced by `scrollElement: HTMLDivElement | undefined`. React's two `useEffect` re-measures become effects on the same keys.
  - `injectStickyStacks(scroll: () => HTMLElement | undefined, deps: () => unknown[]): Signal<{ top: number; bottom: number }>`.
  - `injectRowGrouping` with React's arguments as a function and its result as getters.
  - `DataGridThemeProvider`: `@Directive({ selector: 'gw-data-grid-theme, [gwDataGridTheme]' })` with inputs `theme?: ThemeInput`, `colorMode?: ColorMode`, `density?: Density`. It provides `DATAGRID_THEME: InjectionToken<Signal<ThemeContextValue>>`.
  - `provideDataGridTheme(value: { theme?: ThemeInput; colorMode?: ColorMode; density?: Density }): Provider`.
  - `injectThemeContext(): Signal<ThemeContextValue>` returns `{}` when nothing is provided.
  - `GridUiContextValue<TData>` gets React's members. Its plain values become signals (`layout: Signal<ColumnLayout<TData>>`, `rowHeight`, `headerHeight`, `headerRowCount`, `isRtl`, `floatingFilters`, `classNames`, `dynamicRowHeight`, `filterOpenFor: WritableSignal<string | null>`). Its refs become `rootEl / scrollEl: Signal<HTMLDivElement | undefined>` and `searchEl: WritableSignal<HTMLInputElement | undefined>`. `props` becomes `props: DataGrid<TData>` (the component, whose inputs are signals). The callbacks keep React's names and signatures. `fill` and `rowDrag` are typed `unknown` until 4c/4d, and are absent from 4a's context.

- [ ] **Step 1:** Write `themeProvider.spec.ts`:
  - `'a grid below the provider takes its theme'` asserts `injectThemeContext()().theme` equals `themes.material` inside `<gw-data-grid-theme [theme]="themes.material">`;
  - `'provideDataGridTheme sets the theme for the injector'`;
  - `'without a provider the context is empty'`, which expects `{}`.
- [ ] **Step 2:** Run `pnpm ng test datagrid --watch=false --include tests/unit/themeProvider.spec.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Port the three hooks and write the theme provider and GridContext members. Then run `node scripts/check-core-drift.mjs --write` after moving the three hook files from `exempt` to `patch`.
- [ ] **Step 4:** Run the spec, `pnpm typecheck` and `pnpm check:drift`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): port the virtualizer, sticky stacks and row grouping inject functions and the theme provider`

### Task 2: Test helper `renderGrid`

**Files:**
- Create: `tests/helpers/renderGrid.ts`, `tests/helpers/renderGrid.spec.ts` (uses `DataGrid` from Task 3, so the spec runs with Task 3's first test).

**Interfaces:**
- Produces:
  - `renderGrid<TData>(props: GridProps<TData>, options?: { ref?: { current: DataGrid<TData> | null } }): Promise<{ fixture; rerender(props: GridProps<TData>): Promise<void>; container: HTMLElement }>`.
  - `GridProps<TData>` is React's `DataGridProps<TData>`. Each `on*` notification callback maps onto its output: for multi-field events, the helper calls the callback with React's arguments (`onFilterChange(e.filters, e.globalFilter)`), so twins keep React's callback assertions. Function inputs pass through.
  - `rerender` sets the new props on the same component, like React Testing Library's `rerender`. The helper creates `DataGrid` with `TestBed.createComponent` and `fixture.componentRef.setInput`, subscribes to the outputs, and awaits `fixture.whenStable()`.
- Twin translation rule (for every Phase 4 twin): `render(<DataGrid {...p} ref={ref} />)` becomes `await renderGrid({...p}, { ref })`. `rerender(<DataGrid {...q} />)` becomes `await rerender({...q})`. React element props such as `emptyState={<span>x</span>}` become a template built with the `tplOf('<span>x</span>')` helper, exported from the same file and backed by a tiny host component. Lines that change are marked `// Angular`.

- [ ] Steps run inside Task 3: the helper's spec `'maps onFilterChange to the filterChange output with React arguments'` is written first and fails until Task 3's `DataGrid` exists.

### Task 3: DataGrid, header and virtual body

**Files:**
- Create (exempt "rewritten for Angular"): `DataGrid.ts`, `components/Header/{Header,HeaderGroupRow,HeaderCell}.ts`, `components/Body/{VirtualBody,Row,Cell}.ts`, `components/Overlay/Overlays.ts`, `features/sort/SortIndicator.ts`, `features/resize/ResizeHandle.ts`, `components/templates.ts` (the content-template directives).
- `CellErrorBoundary.tsx` is exempt "Angular has no error boundaries: Cell catches render errors (spec §5.4)".
- Twins (`patch`): `tests/components/DataGrid.spec.ts` (3), `tests/components/ColumnColors.spec.ts` (5; the group-row test passes after Task 4), `tests/components/InfiniteCursor.spec.ts` (2 runs).
- Test (Angular-only): `tests/components/DataGridShell.spec.ts`.

**Interfaces:**
- Consumes: Task 1, `injectDataGrid` (Phase 3).
- Produces:
  - `DataGrid<TData>`: the inputs, outputs and template inputs listed in Global Constraints, plus `contentChild`s for the three template directives.
  - It builds `systemColumns` like React; in 4a only the selection column, the drag and expand columns come in 4c. It calls `injectDataGrid(() => ({ ...inputs, selectionMode, systemColumns, on*: emit }))`. Outputs are wired through the option callbacks; `onConfigChange` emits `configChange` and `configChangeDetail`.
  - It provides `GRID_UI` with `useFactory` over itself.
  - Host bindings: `'[attr.aria-label]': 'null'`, plus `display: block`.
  - The markup is React's render tree minus the parts listed for 4b–4d: no toolbar, DnD context, group panel, filter chips, sidebar, pager, pinned rows, cell menu, shortcuts dialog or row drag preview.
  - Template directives: `DataGridEmptyState` (`ng-template[gwEmptyState]`), `DataGridLoadingState` (`ng-template[gwLoadingState]`) and `DataGridErrorState` (`ng-template[gwErrorState]`, with a `ngTemplateContextGuard` for `{ $implicit: unknown; retry: () => void }`). Each exposes `template: TemplateRef`.
  - `Cell` renders `FlexRender`. A `try/catch` around the cell renderer and accessor shows `locale.renderError` and calls `ctx.onRenderError(error, {rowId, columnId})`.

- [ ] **Step 1:** Write the three twins. Translate React's tests into `renderGrid` calls with the Task 2 rule; assertions are unchanged.
- [ ] **Step 2:** Write `DataGridShell.spec.ts`:
  - `'a new columns input replaces the headers'`;
  - `'aria-label names the grid, not the host'`: `getByRole('grid', { name: 'People' })` exists and `host.getAttribute('aria-label')` is null;
  - `'a cell function that throws shows the render error text and emits renderError'`;
  - `'an emptyState template and a gwEmptyState content template both replace the empty text; the input wins'`;
  - `'gwErrorState gets the error and a retry that loads again'`.
- [ ] **Step 3:** Run the four specs plus `renderGrid.spec.ts`. Expected: FAIL, module not found.
- [ ] **Step 4:** Implement the listed files. Port each React component's JSX to an Angular template line by line: same elements, attributes, classes and inline styles (as `[style.*]` / `[ngStyle]`). React `useMemo` becomes `computed`, `useEffect` becomes `effect`/`afterRenderEffect`, `useRef` on an element becomes `viewChild`.
- [ ] **Step 5:** Run the specs. Expected: all pass except ColumnColors "group rows and footer totals are not coloured" (Task 4). Run three times.
- [ ] **Step 6: Commit** `feat(ui): render the grid shell with header and virtual body`

### Task 4: Group rows, footer totals, selection column, announcer and status bars

**Files:**
- Create (exempt "rewritten for Angular"): `features/grouping/{GroupRow,GroupStatusRow,FooterTotals}.ts`, `features/selection/SelectionColumn.ts` (`createSelectionColumn<TData>(): GridColumnDef<TData>`, whose cell/header are `flexRenderComponent`s), `components/Announcer.ts` (`announce(text: string): void`, reached through a `viewChild`).
- Modify: `DataGrid.ts` (selection banners, footer status line, announcer, footer totals), `components/Body/VirtualBody.ts` (group rows and status rows).
- Test (Angular-only): `tests/components/SelectionColumn.spec.ts`.

- [ ] **Step 1:** Write `SelectionColumn.spec.ts`. React covers these through RowGrouping/ExternalControls, which are later twins, so this pins them now:
  - `'the header checkbox selects every row and shows mixed when some are selected'`;
  - `'a row checkbox toggles its row and emits selectionChange with the rows'`;
  - `'selecting every loaded row of a longer server list offers select all across pages'`.
- [ ] **Step 2:** Run it together with the ColumnColors twin. Expected: FAIL.
- [ ] **Step 3:** Implement the listed files.
- [ ] **Step 4:** All twins and specs from Tasks 3–4 pass, three runs.
- [ ] **Step 5: Commit** `feat(ui): render group rows, footer totals, the selection column and status bars`

### Task 5: The component as the ref

**Files:**
- Modify: `DataGrid.ts` (`implements DataGridRef<TData>`: every method of React's `useImperativeHandle`, with `views` as the live `ViewsApi`).
- Twin (`patch`): `tests/components/HeadlessHistory.spec.ts` (3). Its `renderHeadless` probe becomes `renderHook(() => injectDataGrid(...))`; the ref test uses `renderGrid(..., { ref })`.
- Test (Angular-only): `tests/components/DataGridRef.spec.ts`.

**Interfaces:**
- Produces the public methods of `DataGridRef`, with React's semantics:
  - `exportData`, `copySelection` and `autosizeColumns` get their React bodies now; their UI lands in 4b.
  - `openSidebar` / `closeSidebar` / `openShortcuts` set state the 4b components read.
  - `expandAll` / `collapseAll` / `setDetailExpanded` cover grouping and tree now; detail comes in 4c.
- Where React calls `flushSync`, the `views` actions run synchronously and the getters read signals.

- [ ] **Step 1:** Write the HeadlessHistory twin and `DataGridRef.spec.ts`:
  - `'getConfig / setConfig / exportConfig / importConfig round-trip the layout'`;
  - `'selectAll selects every row id and acrossPages switches to all mode'`;
  - `'getSelectedRows returns the selected data'`;
  - `'views actions apply at once and the getters read the new state'`;
  - `'startEditing opens an editable cell and stopEditing closes it'`;
  - `'destroying the grid during a fetch logs no error'`, which spies on `console.error` and `ErrorHandler`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the ref methods.
- [ ] **Step 4:** PASS, three runs.
- [ ] **Step 5: Commit** `feat(ui): expose the DataGridRef methods on the component`

### Task 6: Entries, SSR, Zone.js and docs

**Files:**
- Modify (`patch`): `src/lib/index.ts`, which restores React's `DataGrid` and `DataGridThemeProvider` exports and adds `provideDataGridTheme` and the three template directives.
- Twins (`patch`): `tests/unit/publicSurface.spec.ts` (3). The runtime key list adds the Angular-only exports, marked `// Angular`, and the headless list checks `inject*` names too. `tests/ssr/ssr.spec.ts` (5) uses `renderApplication` from `@angular/platform-server` under `// @vitest-environment node`.
- Create: `tests/components/DataGridTypes.spec.ts` (Review Focus 2) and `tests/components/zone.spec.ts`.
- Modify: `package.json` adds `@angular/platform-server` (devDependency, `^22.3.0`); `.size-limit.json` measures the main entry as `{ DataGrid }` (React's import); `docs/FEATURE_PARITY.md` and `docs/DECISIONS.md` get the 4a rows.

- [ ] **Step 1:** Write the twins and both new specs.
  - zone.spec: `'renders rows and follows a new data input under provideZoneChangeDetection'`.
  - DataGridTypes: a host component whose template binds `(rowClick)="last = $event.row.original.name"` with `last: string`, plus `// @ts-expect-error` on a wrong-type binding.
- [ ] **Step 2:** Run them. Expected: FAIL (`DataGrid` is not exported; platform-server is missing).
- [ ] **Step 3:** Wire the exports and install platform-server. If `ng test` cannot run a `node`-environment file, add a `vitest.ssr.config.ts` run by `pnpm test:ssr`, chained into `pnpm test`, and record the ruling.
- [ ] **Step 4:** Run the full definition of done (`pnpm lint && pnpm typecheck && pnpm build && pnpm test && pnpm size && pnpm check:drift`), plus `pnpm check:pack` and `pnpm test:e2e:docker`. Expected: all green. Size limits follow the Global Constraints rule.
- [ ] **Step 5: Commit** `feat: export DataGrid and the theme provider`. Then run the final whole-branch review, apply the fix pass, push `feat/ui-shell` and open the PR against `feat/headless`.
