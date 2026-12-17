# angular-gridwise: port of @gridwise/react to Angular — design

Status: **approved by the user** (2026-12-17)

## 1. Intent

Ship `@gridwise/angular`, the Angular member of the GridWise family (`@gridwise/react`, `@gridwise/vue`): the same
AG Grid-style data grid (TanStack Table v9 + TanStack Virtual + Tailwind v4), with every feature, prop, ref method,
locale string, theme and behaviour of `@gridwise/react` **4.6.1** (commit `ab7d19b`), expressed the way Angular
developers expect a library to look, install and behave.

The only reference is `react-gridwise` (read-only, never modified). Repo: `github.com/normanaranez/angular-gridwise`,
default branch `master`, local folder `../angular-gridwise`.

## 2. Goals, non-goals, anti-goals

**Goals**
- Feature parity with React 4.6.1: 85 inputs, 30 ref methods + `views`, ~163 locale keys, 6 theme presets, 4 package
  entries, headless mode, server data modes, grouping, tree data, editing, export, persistence, views, hotkeys, RTL.
- Every React test (≈812 unit/component/SSR tests in 56 files, 22 e2e specs incl. axe + visual) has an Angular twin
  that asserts the same behaviour.
- A normal Angular library: Angular CLI workspace, `ng-packagr` (Angular Package Format), standalone components,
  signals, `OnPush`, works zoneless and with Zone.js, SSR-safe, `ng add @gridwise/angular` sets up styles.
- Official TanStack Angular adapters for every TanStack dependency.
- Docs site with the same pages and live examples as React's, deployed to `normanaranez.github.io/angular-gridwise/`.

**Non-goals**
- Angular < 22 support. NgModule-based API (standalone only; NgModule apps can still import standalone components).
- Features React doesn't have (they come later, React-first, like any GridWise feature).
- Reproducing React-only APIs literally (`ReactNode`, hooks, `forwardRef`).

**Anti-goals** (failure even if it "works")
- An API that feels like React in Angular clothing (render-prop callbacks everywhere, a ref object instead of the
  component's own public methods, `on*` inputs for plain notifications).
- Silent behaviour drift from React: different keyboard handling, ARIA, config shape or stored config format.
  `GridConfig`, `SCHEMA` and stored views must be byte-compatible with React's, so a config exported from one
  GridWise grid imports into another.
- Publishing anything to npm before it is complete and tested.

## 3. Constraints

- Never modify `react-gridwise`. Port from its pinned commit (`ab7d19b`), read with `git show`, not its working tree.
- Same repo rules as React's `CLAUDE.md` (copied and adapted into this repo's `CLAUDE.md`): spec → approval → plan,
  TDD, `feat/*` branches off `master`, Conventional Commits, Changesets, ask before public API changes, commit / push /
  publish only when asked.
- ESM only (APF is FESM2022 already). MIT. Same funding / repository metadata pattern as React's `package.json`.
- Bundle budgets measured with size-limit the same way as React (rule: raise only by the measured amount, rounded up
  to the next whole kB, plus 1 kB) and recorded in `docs/DECISIONS.md`.

## 4. Approaches considered (build tooling)

| | Approach | Trade-off | Verdict |
| --- | --- | --- | --- |
| A | **Angular CLI workspace**: `ng-packagr` library, `@angular/build` apps (esbuild + Vite dev server), `ng test` on Vitest | Standard Angular Package Format, partial-Ivy output that every Angular app consumes; the dev loop already runs on Vite | **Chosen by the user** ("do how normal angular does") |
| B | Analog / `@analogjs/vite-plugin-angular` everywhere | All plain Vite, but non-standard library output and a smaller support base | Rejected |
| C | pnpm monorepo cloned from React's layout with custom Vite builds | Matches React's tree, fights Angular's toolchain | Rejected |

## 5. Decisions (the how)

### 5.1 Workspace and tooling

Created with the CLI the normal way, using pnpm:

```
ng new angular-gridwise --create-application=false --package-manager=pnpm
ng generate library datagrid      # projects/datagrid  → @gridwise/angular
ng generate application docs      # projects/docs (router, SSG off, no SSR)
ng generate application repro-template
ng add angular-eslint
```

| Concern | React | Angular |
| --- | --- | --- |
| Layout | `packages/datagrid`, `apps/docs`, `examples/repro-template`, `e2e/` | `projects/datagrid`, `projects/docs`, `projects/repro-template`, `e2e/` (one `angular.json`) |
| Library build | Vite lib mode + `tsc` + Tailwind CLI | `ng build datagrid` (ng-packagr) then Tailwind CLI → `dist/datagrid/styles.css` |
| Docs build | Vite + React Router + MDX | `ng build docs` (`@angular/build:application`), Angular Router |
| Unit tests | Vitest + Testing Library React + jsdom | `ng test` (`@angular/build:unit-test`, Vitest runner, jsdom) + `@testing-library/angular` |
| Lint | oxlint | angular-eslint (lints templates too; oxlint can't) |
| E2E | Playwright in `mcr.microsoft.com/playwright:v1.65.2-noble` | Same, same image, same `test:e2e:docker` script |
| Release | Changesets → `changeset publish` | Changesets on `projects/datagrid/package.json`, publishing `dist/datagrid` (`publishConfig.directory`) |
| Styles | Tailwind v4 | Tailwind v4 (`@tailwindcss/postcss` in apps, Tailwind CLI for the library CSS) |
| TypeScript | 7 (root) | Whatever range the Angular 22 compiler supports (pinned; recorded in DECISIONS) |

### 5.2 Dependencies

| React | Angular |
| --- | --- |
| `@tanstack/react-table` | `@tanstack/angular-table` 9.x |
| `@tanstack/react-virtual` | `@tanstack/angular-virtual` |
| `@tanstack/react-hotkeys` | `@tanstack/angular-hotkeys` |
| `@tanstack/react-pacer` | `@tanstack/angular-pacer` |
| `@tanstack/react-query` (optional peer) | `@tanstack/angular-query` (optional peer) |
| `@dnd-kit/*` | `@angular/cdk/drag-drop` (no Angular dnd-kit exists; CDK is Angular's official one) |
| `write-excel-file` | same |
| peers `react`, `react-dom` | peers `@angular/core`, `@angular/common`, `@angular/cdk` `>=22` |

Phase 1 opens with a **spike** that proves each adapter covers what React relies on (hotkeys: element scoping, exact
modifiers, `ignoreInputs`; pacer: debounce/throttle timelines; virtual: dynamic measuring, `scrollToIndex` with
padding; CDK: 6 px drag threshold, horizontal lock, keyboard reorder, group-panel drops, row drop slots). A gap is
bridged on top of the adapter, never by swapping in the core package; anything unbridgeable comes back to the user.

### 5.3 Public API mapping

Names keep React's meaning; shape follows Angular idioms.

| React | Angular |
| --- | --- |
| `<DataGrid … />` | `DataGrid` standalone component, selector `gw-data-grid`, generic `DataGrid<TData extends RowData>` (TData inferred under `strictTemplates`) |
| props | signal `input()`s with React's names and defaults; `columns`, `getRowId` are `input.required` |
| notification callbacks (`onSortChange`, `onRowClick`, …, 17 of them) | `output()`s without `on`: `sortChange`, `rowClick`, … Multi-argument callbacks emit one event object: `filterChange: {filters, globalFilter}`, `selectionChange: {selection, selectedRows}`, `columnOrderChange: {columnOrder, columnId}`, `detailExpandedChange: {row, expanded}` |
| callbacks whose return value or presence matters (`onCellEdit`/`onCellsEdit` return a promise for async save; `onCellContextMenu` suppresses the native menu when set; `getContextMenuItems`, `canDropRow`, `isRowSelectable`, `hasDetail`, `fetchPage`, `fetchGroups`, `fetchAllForExport`, `getFilterOptions`, `migrate`) | stay **function inputs** with React's names |
| `config` + `onConfigChange(config, change)` | `config` input + `configChange` output emitting `GridConfig` (so `[(config)]` works) + `configChangeDetail` output emitting `{config, change}` |
| `emptyState`, `loadingState`: `ReactNode` | `TemplateRef` inputs **and** content templates: `<ng-template gwEmptyState>`, `<ng-template gwLoadingState>` |
| `errorState(error, retry)` | `<ng-template gwErrorState let-error let-retry="retry">` (typed context guard) or `TemplateRef` input |
| `toolbar(defaultToolbar)` | `<ng-template gwToolbar let-defaultToolbar>` where `defaultToolbar` is a `TemplateRef` you place with `ngTemplateOutlet` |
| `renderDetail(row)` | `<ng-template gwDetail let-row>` or `TemplateRef` input `detailTemplate` |
| `treeData.renderLabel(row, label)` | `string \| TemplateRef<{$implicit: row, label}>`-returning function |
| column `cell` / `header` / `footer` renderers | TanStack Angular's `flexRender` contract: string, `TemplateRef`, or `flexRenderComponent(Component, {inputs})` |
| `meta.editor: ComponentType<CellEditorProps>` | `meta.editor: Type<unknown>`: an Angular component whose signal inputs are `CellEditorProps`' fields (`value`, `row`, `columnId`, `onChange`, `onCommit`, `onCancel`, `error`, `options`, `ariaLabel`, `initialText`), created with `NgComponentOutlet` inputs |
| `ref: DataGridRef<TData>` | the component itself: `viewChild(DataGrid)` / `#grid` exposes every `DataGridRef` method and `views`; `DataGrid implements DataGridRef<TData>` |
| `useDataGrid(options)` | `injectDataGrid(() => options)` (TanStack's `inject*` convention): options read in a reactive context, returns a signal-backed `DataGridInstance` |
| other hooks (`useGridConfig`, `useRowSelection`, …) | internal `inject*` functions on signals |
| `DataGridThemeProvider` | `DataGridThemeProvider` directive/component (`gw-data-grid-theme`, `[theme]`) + `provideDataGridTheme(theme)` for DI |
| `./react-query` → `useGridInfiniteQuery` | `./angular-query` → `injectGridInfiniteQuery`; its `gridProps` become `gridHandlers` you bind to the outputs |
| `'use client'` | n/a; browser-only code guarded with `isPlatformBrowser` / `afterNextRender` |

Pure TypeScript modules (filter matchers, config/`SCHEMA`, server groups, clipboard, CSV/Excel export, edit parsing,
paste/fill planning, drop slots, column tree, themes, tokens, `en`) are copied verbatim and kept in sync by a
**drift check** (`scripts/check-core-drift.mjs` + manifest) against the pinned React commit, run in CI.

Everything else exported from React's three entries keeps its name (`themes`, `en`, `mergeLocale`, storage adapters,
`CONFIG_VERSION`, `configsEqual`, `defaultHotkeys`, `aggregations`, `matchFilter`, `TREE_COLUMN_ID`, all types).

### 5.4 Behaviour that needs an Angular-specific answer

- **Cell render errors.** React's `CellErrorBoundary` catches any render error. Angular has no error boundaries: the
  grid catches errors thrown by `cell` functions / accessors and by `flexRenderComponent` creation, shows
  `locale.renderError` and calls the `renderError` output; errors thrown later inside a user component go to Angular's
  `ErrorHandler`. Documented as the one known difference.
- **Change detection.** All components `OnPush` on signals; the full test suite runs zoneless (Angular 22's default),
  plus a smoke suite with Zone.js.
- **Data input.** `data` is compared by reference (the Angular/signals norm); in-place mutation needs a new array.
  Documented.
- **SSR.** React's `ssr.test` becomes a `renderApplication` test with `@angular/platform-server`.
- **Ref live-state lesson (React 2026-12-17).** Ref getters read signals, so app controls see state immediately.
- **`views` name clash** (builder's call). React has both a `views` prop (`GridView[]`) and `ref.views` (`ViewsApi`); one
  class can't hold both. The input is declared `builtInViews = input<GridView[]>([], { alias: 'views' })`, so templates
  still bind `[views]` exactly as React's prop, and the component's public `views` property is the `ViewsApi`, as on
  React's ref. No public name changes.
- **Visual baselines** (builder's call). Components port React's markup and Tailwind classes 1:1. The Angular
  `visual.spec` records its own baselines in the Playwright image (the gate); a non-blocking `visual-parity` report
  compares each against React's baseline at `ab7d19b` and is reviewed in Phase 6.

### 5.5 Package

`@gridwise/angular`, starts at `0.1.0`, `"private": true` until the user asks to release. Entries: `.`,
`./headless`, `./angular-query` (ng-packagr secondary entry points), `./styles.css`. `ng add` schematic adds
`@gridwise/angular/styles.css` to the app's `angular.json` styles. 1.0.0 when parity is complete and the user asks.

### 5.6 Docs

Angular app with the same pages, navigation, landing, playground and 61 live examples as React's docs. Pages are
Markdown rendered with `ngx-markdown`, with live examples placed by a `<gw-example name="…">` marker; API tables
generated from the library's `types.ts` JSDoc like React's `generate-api.ts`. Same look (fonts, brand, colours).

## 6. Phases

1. **Scaffold + spike** — workspace, CI (ci / docs / release / labels / needs-repro), CLAUDE.md, CONTRIBUTING, docs
   shell, drift check, `FEATURE_PARITY.md` inventory, `DECISIONS.md`, adapter spike (§5.2).
2. **Core** — verbatim pure modules + their unit tests, drift-checked.
3. **Headless** — `injectDataGrid` and internal `inject*` functions, `./headless` entry, its tests.
4. **UI** — `DataGrid` and every component/feature, component tests, `./angular-query`, `ng add`.
5. **Docs + e2e** — all pages and examples, Playwright specs, axe, visual baselines, size budgets, bench.
6. **Parity sign-off** — fresh-reviewer pass over the whole port; release only when the user asks.

Each phase: its own plan in `docs/superpowers/plans/`, a `feat/*` branch, PR, CI green.

## 7. Left to the builder

File layout inside `projects/datagrid/src/lib`, internal service/function split, test helper design, exact CI step
order, Tailwind wiring details, how ngx-markdown pages are loaded. Any React behaviour that looks like a bug is
flagged in `FEATURE_PARITY.md` and asked about, never silently fixed or copied.
