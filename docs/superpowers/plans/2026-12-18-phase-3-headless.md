# Phase 3: Headless Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port React's `useDataGrid` and the hooks it is built from to signal-based `inject*` functions, export `injectDataGrid` from the main and `./headless` entries, and port the React tests that exercise them.

**Architecture:**
- Each React hook becomes an `inject*` function in the same file as React's hook. That file was a pure-part `patch` in Phase 2; it stays a `patch`, now holding the Angular hook too.
- An `inject*` function takes its options as a function (`() => options`) and reads them in reactive contexts. It returns React's API object, implemented with getters over signals, so the TypeScript interfaces stay React's.
- Test twins run through a `renderHook`/`act` helper with React Testing Library's shape, so each twin is React's file plus a small stored patch.

**Tech Stack:** Angular 22 signals (`signal`, `computed`, `effect`, `untracked`, `DestroyRef`), `@tanstack/angular-table` `injectTable`, `@tanstack/angular-pacer` `injectDebouncer`/`injectThrottler` (Phase 1 contract), Vitest via `ng test`.

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md` (§5.3 mapping, §5.4 behaviour, §6 Phase 3).

## Global Constraints

- **Public API, from spec §5.3:**
  - `injectDataGrid<TData extends RowData>(options: () => InjectDataGridOptions<TData>): DataGridInstance<TData>`.
  - `InjectDataGridOptions` is React's `UseDataGridOptions`, renamed as in `docs/FEATURE_PARITY.md`.
  - `DataGridInstance`, `GridActions`, `DataState` and the `publicTypes` re-exports keep React's names and members.
  - `DataGridInstance.table` is angular-table's `Table<GridFeatures, TData>`.
  - No other public names change.
- **Same-name mapping:** every hook keeps its file and React's name with `use` → `inject` (`useGridConfig` → `injectGridConfig`, `useTreeModel` → `injectTreeModel`, …). Internal option interfaces keep React's names.
- **Reactivity:**
  - Every member of a returned API object that React re-renders on is a getter over a signal or `computed`.
  - Methods are plain functions that write signals.
  - Reading a getter inside `computed`, `effect` or a template tracks it.
- **Effects:** `useEffect`/`useLayoutEffect` → `effect` (cleanup with `onCleanup`); `useMemo` → `computed`; `useRef` → a plain variable; `useCallback` → a plain function; `useSyncExternalStore` → a signal written by the subscription; teardown → `DestroyRef.onDestroy`.
- **Pacer:** `useDebouncedCallback` → `injectDebouncer(fn, opts).maybeExecute`; `useThrottledCallback` → `injectThrottler(fn, opts).maybeExecute`, with React's `wait`, `leading` and `trailing`.
- **Injection context:** every `inject*` function needs one. Outside one, Angular's own `NG0203` error surfaces unchanged.
- **Drift:**
  - Hook files and twins are `patch` entries, recorded with `node scripts/check-core-drift.mjs --write`.
  - A twin's patch may change only imports, `use*(` → `inject*(() => (`, the closing paren, `@testing-library/react` → `../helpers/renderHook`, and lines that cannot run in Angular. Each such line gets a `// Angular:` comment.
- **Same names and counts:** a twin keeps every React test name and assertion. A test that cannot assert the same thing is a finding in `docs/FEATURE_PARITY.md`, not a deletion.
- **Not in this phase:** `useGridVirtualizer`, `useRowDrag`, `useFillHandle`, `useStickyStacks` and `useRowGrouping` move to Phase 4. Only components call them, and only component tests cover them.
- **Definition of done per task:** `pnpm ng test datagrid --watch=false`, `pnpm typecheck`, `pnpm lint` and `pnpm check:drift` are green. The last task runs the full definition of done from CLAUDE.md, plus `pnpm test:e2e:docker`.

## Review Focus

1. **Stale destructuring.** `const { rows } = grid` captures a value, not a getter. Pinned in Task 7: a `computed(() => grid.rows.length)` updates after `data` changes, and the JSDoc on `injectDataGrid` says to read members off the instance.
2. **Effect order on first run.** React runs hydration (`useGridConfig` reading storage) before the first write. If Angular effects run in a different order, an empty config could overwrite stored state. Pinned by the `useGridConfig` twin's storage tests, run unchanged.
3. **Teardown.** After destroy, in-flight `fetchPage`/`fetchGroups` responses, debounced config writes and timers must neither write state nor throw. Pinned in Tasks 3–5: a twin test, or an Angular-only test where React has none, that `unmount()`s mid-request and asserts no write and no error.
4. **Options that change.** A new `data` array, `columns` or `config` passed through the options function must re-derive exactly as React re-renders do: same resets, no extra `onConfigChange`. Pinned by the twins' `rerender` tests, and in Task 7 by an Angular-only test where `data` changes and the page clamps.
5. **Called outside an injection context.** It must fail loudly, never half-work. Pinned in Task 7: `expect(() => injectDataGrid(() => opts)).toThrow(/NG0203/)`.

---

### Task 1: Test harness and the last framework-free files

**Files:**
- Create: `projects/datagrid/tests/helpers/renderHook.ts`, `projects/datagrid/tests/helpers/renderHook.spec.ts`
- Create (`same` or `patch`): `src/lib/components/Sidebar/sidebarTabs.ts`, `src/lib/components/layout.ts`
- Modify: `scripts/core-drift.json`; relabel stale `(Phase 2)` exempt reasons (publicSurface, publicTypes, selectionPerf → Phase 3/4)

**Interfaces:**
- Produces:
  - `renderHook<R, P extends object = object>(cb: (props: P) => R, opts?: { initialProps?: P }): { result: { readonly current: R }; rerender(props?: P): void; unmount(): void }`
  - `act(fn: () => void | Promise<void>): void | Promise<void>` (runs `fn`, then `TestBed.tick()`)
  - `waitFor`, re-exported from `@testing-library/dom`
  - `cb` runs once, inside a fresh child `EnvironmentInjector`. `props` is a proxy whose reads (including spread) track a props signal. `rerender` sets that signal and ticks. `unmount` destroys the injector.

- [ ] **Step 1:** Write `renderHook.spec.ts`:
  - `'runs effects after act'`: an effect writes to an array once `act` returns.
  - `'rerender updates props read in a computed'`: a `computed(() => props.n * 2)` reads 4 after `rerender({ n: 2 })`.
  - `'spreading props tracks them'`: `computed(() => ({ ...props }).n)`.
  - `'unmount runs DestroyRef callbacks and stops effects'`.
- [ ] **Step 2:** Run with `--include projects/datagrid/tests/helpers/renderHook.spec.ts`. Expected: FAIL, module missing.
- [ ] **Step 3:** Implement the helper. Copy `sidebarTabs.ts` and `layout.ts` (patch out any React type). Update the manifest.
- [ ] **Step 4:** Expected: all green, `check:drift` green.
- [ ] **Step 5: Commit** `test: add a renderHook helper for inject functions and port the last framework-free files`

### Task 2: `injectWarnOnce`, `injectRowSelection`, `injectViews`

**Files:**
- Modify (`patch`): `core/warnOnce.ts` (+ `injectWarnOnce(condition: () => boolean, message: () => string): void`), `features/selection/useRowSelection.ts` (+ `injectRowSelection`), `features/persistence/views.ts` (+ `injectViews`; drop the file-wide eslint-disable)
- Twins (`patch`): `tests/unit/selection.spec.ts`, `tests/unit/views.spec.ts`. Restore the `useRowSelection`/`useViews` describe blocks through the helper; they become full twins (20 and 31 tests).

**Interfaces:**
- Produces:
  - `injectRowSelection(options: () => { mode: SelectionMode; rowIds: () => string[]; isSelectable?: …; state?: …; onChange?: … }): RowSelectionApi`. React's option names, read through the function.
  - `injectViews(options: () => UseViewsOptions): ViewsApi`, with React's option names.

- [ ] **Step 1:** Restore the hook blocks in both twins (React's text through the patch rules). **Step 2:** RED on the missing `inject*`. **Step 3:** Implement. **Step 4:** Green; counts are 20 and 31. **Step 5: Commit** `feat(headless): port row selection, saved views and warn-once to inject functions`

### Task 3: `injectGridConfig`

**Files:**
- Modify (`patch`): `features/persistence/useGridConfig.ts`, React's file with `useGridConfig` → `injectGridConfig`
- Twin (`patch`): `tests/unit/useGridConfig.spec.ts` (31 tests)

**Interfaces:**
- Produces: `injectGridConfig(options: () => UseGridConfigOptions): GridConfigApi`, plus the `GridConfigApi`/`UpdateOptions` types exactly as in React. The debounced storage write uses `injectDebouncer` with React's wait.

- [ ] **Step 1:** Copy the twin. **Step 2:** RED. **Step 3:** Implement. Hydration from `storage` happens before any write (Review Focus 2). The pending write is flushed or cancelled on destroy, as React's cleanup does (Review Focus 3). **Step 4:** Green, 31 tests. Re-run three times (async). **Step 5: Commit** `feat(headless): port the grid config store to injectGridConfig`

### Task 4: `injectInfiniteRows`

**Files:**
- Modify (`patch`): `features/infinite/useInfiniteRows.ts`
- Twin (`patch`): `tests/unit/useInfiniteRows.spec.ts` (23 tests)

**Interfaces:**
- Produces: `injectInfiniteRows<TData, TCursor>(options: () => UseInfiniteRowsOptions<TData, TCursor>): InfiniteRowsApi`, with React's return shape (`rows`, `status`, `error`, `hasNextPage`, `isFetching`, `totalCount`, `fetchNextPage`, `retry`, `refresh`). Also `DataQuery`/`InfiniteStatus` types.

- [ ] **Step 1:** Twin. **Step 2:** RED. **Step 3:** Implement. Cursors compare with `sameCursor`; a response after destroy or after a newer query is dropped. **Step 4:** Green, 23 tests, three runs. Also an Angular-only test `'a response after destroy writes nothing'`, if the twin has none. **Step 5: Commit** `feat(headless): port infinite and server rows to injectInfiniteRows`

### Task 5: `injectServerGroups`

**Files:**
- Modify (`patch`): `features/grouping/useServerGroups.ts`
- Test (Angular-only, because React tests this only through `<DataGrid>`): `tests/unit/injectServerGroups.spec.ts`

**Interfaces:**
- Consumes: `injectInfiniteRows` (Task 4).
- Produces: `injectServerGroups<TData>(options: () => UseServerGroupsOptions<TData>): ServerGroupsApi<TData>` (React's shape, `tree` included).

- [ ] **Step 1:** Write tests named after React's `ServerGrouping.test` loading cases, asserting on the API instead of the DOM:
  - `'fetchGroups receives pageIndex 0 for a first page, then 1'`
  - `'loads the top level with fetchGroups({ groupKeys: [] })'`
  - `'opening a last-level group calls fetchPage with groupKeys [Sales]'`
  - `'opening an upper-level group calls fetchGroups with its path'`
  - `'groupDefaultExpanded={-1} never calls fetchPage'`
  - `'a filter change refetches and keeps open groups open'`
  - `'only the latest response lands after rapid filter changes'`
  - `'never more than 6 requests in flight'`
  - Plus `'a response after destroy writes nothing'`.
- [ ] **Step 2:** RED. **Step 3:** Implement (`useReducer` → a signal plus a reducer function). **Step 4:** Green, three runs. **Step 5: Commit** `feat(headless): port server grouping to injectServerGroups`

### Task 6: Tree data

**Files:**
- Modify (`patch`): `features/tree/useTreeData.ts` (`injectTreeModel`, `injectTreeColumns`)
- Create (`patch`): `features/tree/treeColumns.ts`. `wrapColumnsForTree` and `createTreeColumn` stay as in React. `TreeCell` becomes a standalone OnPush component in the same file, and the column's `cell` returns `flexRenderComponent(TreeCell, { inputs })`.
- Create: `components/GridContext.ts`, holding the internal `GRID_UI` `InjectionToken`, `GridUiContextValue` (only the members used so far; Phase 4 completes it) and `injectGridUi()`. `injectGridUi()` throws React's message when nothing provides the token.
- Test (Angular-only): `tests/unit/treeColumns.spec.ts`

**Interfaces:**
- Produces: `injectTreeModel`/`injectTreeColumns`, with React's parameters as functions; `createTreeColumn` with React's signature.

- [ ] **Step 1:** Write tests:
  - `'filler rows read undefined and aggregated columns show the aggregate of leaf rows'` (`wrapColumnsForTree`)
  - `'the tree column exports with indentation'` (`meta.exportValue`)
  - `'the tree cell renders the expand button and label'`: renders through `FlexRender` with `GRID_UI` provided, then checks the `aria-label`/`aria-expanded` from `en`, and that `renderLabel` returns a string.
- [ ] **Step 2:** RED. **Step 3:** Implement. **Step 4:** Green. **Step 5: Commit** `feat(headless): port the tree model and tree column`

### Task 7: `injectCellEditing` and `injectDataGrid`

**Files:**
- Modify (`patch`): `features/editing/useCellEditing.ts` (`injectCellEditing`); `core/useDataGrid.ts`, React's file with `useDataGrid` → `injectDataGrid`, `useTable` → `injectTable` and `UseDataGridOptions` → `InjectDataGridOptions`
- Twins (`patch`): `tests/components/EditingCore.spec.ts` (19), `tests/unit/selectionPerf.spec.ts` (1)
- Test (Angular-only): `tests/unit/injectDataGrid.spec.ts`

**Interfaces:**
- Consumes: Tasks 2–6.
- Produces: the public `injectDataGrid` (Global Constraints). `DataGridInstance` members are getters, and `options` returns the current options object.

- [ ] **Step 1:** Write the twins and `injectDataGrid.spec.ts`. The latter checks behaviour React covers only through `<DataGrid>`, each test named after the React component test it mirrors:
  - `rows` in display order after `actions.setSorting`;
  - `actions.setColumnFilter` and `setGlobalFilter`;
  - `actions.setGrouping` → `grouped` and `isGroupRow`;
  - `pagination` (first `pageSize` rows, page size defaults to 25, a sort goes back to page 1, data that shrinks clamps the page index);
  - `selection.count` and `selectedRows`;
  - `tree.expandAll`;
  - `history.undo` after `actions.setDensity`;
  - `data.isServer` with `fetchPage`.
  - Plus Review Focus 1 and 5 (`computed` over `grid.rows`; `NG0203` outside an injection context).
- [ ] **Step 2:** RED. **Step 3:** Implement `injectCellEditing`, then `injectDataGrid`. **Step 4:** Green, three runs. **Step 5: Commit** `feat(headless): port useDataGrid to injectDataGrid`

### Task 8: Entries, types and docs

**Files:**
- Modify (`patch`): `src/lib/index.ts` and `src/lib/headless.ts`. Restore React's `useDataGrid`/`publicTypes` lines as `injectDataGrid` and `InjectDataGridOptions`.
- Create (`patch`): `src/lib/publicTypes.ts`
- Twin (`patch`): `tests/unit/publicTypes.spec.ts` (9), with `UseGridInfiniteQueryOptions` cases marked `// Angular: Phase 4` per the twin rule
- Modify: `smoke.spec.ts` (both entries export `injectDataGrid`), `docs/FEATURE_PARITY.md` (Phase 3 rows, the Phase-4 move of the UI hooks), `docs/DECISIONS.md` (getter-based instance, options as a function, `renderHook` twins, UI hooks moved to Phase 4)

- [ ] **Step 1:** Write the smoke assertions. **Step 2:** RED. **Step 3:** Wire the entries and record the patches. **Step 4:** The full definition of done, plus `pnpm test:e2e:docker`. **Step 5: Commit** `feat: export injectDataGrid from the main and headless entries`. Push `feat/headless` and open the PR (base `feat/core` until #2 merges).
