# Decisions

Every dependency choice and every intentional difference from `@gridwise/react`, with the reason. The design is
[`superpowers/specs/2026-12-17-angular-port-design.md`](superpowers/specs/2026-12-17-angular-port-design.md); this file
records what was decided or found while building it. The port follows React at the commit pinned in
`scripts/core-drift.json` (`c33b8fa`, `@gridwise/react` 4.16.0, since 2026-12-30; the port was built from `ab7d19b`, `@gridwise/react` 4.6.1).

## Dependencies

| React | Angular | Why |
| --- | --- | --- |
| `@tanstack/react-table` | `@tanstack/angular-table` ^9.3.2 | Official Angular adapter, same 9.x line |
| `@tanstack/react-virtual` | `@tanstack/angular-virtual` ^6.2.2 | Official Angular adapter (same `virtual-core`) |
| `@tanstack/react-hotkeys` | `@tanstack/angular-hotkeys` ^1.0.0 | Official Angular adapter |
| `@tanstack/react-pacer` | `@tanstack/angular-pacer` ^0.27.0 | Official Angular adapter (no `*Callback` helpers; see Spike) |
| `@tanstack/react-query` (optional peer) | `@tanstack/angular-query` (optional peer) | Official Angular adapter |
| `@dnd-kit/core`, `sortable`, `modifiers`, `utilities` | `@angular/cdk/drag-drop` (peer `>=22`) | No Angular dnd-kit exists; CDK is Angular's official drag and drop |
| `write-excel-file` | through `@gridwise/core` | Framework-free |
| Testing Library React | `@testing-library/angular` + `@testing-library/user-event` | Official counterpart; same queries keep assertions identical |
| MDX + React Router | Markdown (`ngx-markdown`) + Angular Router | Angular has no MDX; see Docs |

React's row drag is hand-rolled (pointer and keyboard, `features/rowDrag/useRowDrag.ts`), not dnd-kit, so CDK only
replaces dnd-kit where React uses it: column reordering in the header and the columns sidebar, and group-panel chips.

## Tooling

- **Angular CLI workspace (2026-12-17).** `ng new` + `ng generate library/application`, pnpm. Angular 22's CLI builds
  libraries with `@angular/build:library` (Angular Package Format, partial compilation); there is no separate
  `ng-packagr` dependency. Secondary entry points (`headless`, `angular-query`) come from the library `package.json`
  `exports` map pointing at `.ts` files.
- **TypeScript `~6.0` (2026-12-17).** The Angular 22 compiler requires `>=6.0 <6.1`. React's root uses TypeScript 7.
- **angular-eslint, not oxlint.** oxlint can't lint Angular templates. Configs are ESM (`"type": "module"`).
- **Unit tests: `ng test`** (`@angular/build:unit-test`, Vitest runner, jsdom), zoneless by default.
- **Playwright pinned exactly to 1.65.2** with the `mcr.microsoft.com/playwright:v1.65.2-noble` image, as in React.
  Run e2e with `pnpm test:e2e:docker`; afterwards run `pnpm install --frozen-lockfile` on the host (the container
  relinks `node_modules`).
- **Unpublishable until released.** `projects/datagrid/package.json` has `"private": true` (pinned by
  `tests/unit/packageManifest.spec.ts`) because `release.yml` runs `changeset publish` on every push to `master`.
  Changesets publishes `dist/datagrid` through `publishConfig.directory`.
- **Size budgets at the repo root** (`.size-limit.json`, `pnpm size`): the library `package.json` is copied into
  `dist`, so it carries no scripts. Limits start at React's (128 kB / 46 kB / 4.5 kB) and are re-measured in Phase 4.
- **Drift check** (`pnpm check:drift`): every file under React's `packages/datagrid/{src,tests}` is listed as `same`,
  `patch` or `exempt` in `scripts/core-drift.json`; React is read at the pinned commit only.

## Phase 1 spike (2026-12-17)

Each gate is a test that fails when the one option it depends on is changed (the "mutation").

| Gate | Result | Evidence | Mutation that fails it |
| --- | --- | --- | --- |
| `@tanstack/angular-table` 9.3.2 | **GO** | `tests/contracts/table.contract.spec.ts`, 4/4: rows follow a `data` signal; a `null` group is keyed `"null"`; `autoResetExpanded: false` keeps opened groups; a feature after `rowExpandingFeature` can wrap `row.toggleExpanded` (React's `serverGroupExpandingFeature`) | `autoResetExpanded: true`; dropping the wrapping feature |
| `@tanstack/angular-virtual` 6.2.2 | **GO** | `tests/contracts/virtual.contract.spec.ts`, 6/6 (overscan and count follow signals, measured sizes change the total, `scrollToIndex` honours `scrollPaddingStart`/`End`) + browser check in `e2e/spike-cdk-drag.spec.ts` (real `measureElement`, `scrollToIndex(end)` lands above the sticky bottom stack) | no `scrollPaddingEnd` |
| `@tanstack/angular-hotkeys` 1.0.0 | **GO** | `tests/contracts/hotkeys.contract.spec.ts`, 9/9: element-target scoping, exact modifiers (Ctrl+Meta+Z doesn't fire Mod+Z), `ignoreInputs`, `event.target` reaches the handler, `Shift+/` fires, unregistered on destroy, `formatForDisplay` strings identical to `@tanstack/react-hotkeys` (`⌘ Z`, `Ctrl+Z`, `Shift+/`) | `ignoreInputs: false`; `target: document` |
| `@tanstack/angular-pacer` 0.27 | **GO with bridge** | `tests/contracts/pacer.contract.spec.ts`, 4/4. No `useDebouncedCallback`/`useThrottledCallback` counterparts. Bridge: `injectDebouncer(fn, { wait }).maybeExecute(...)` and `injectThrottler(fn, { wait: 16, leading: true, trailing: true }).maybeExecute(...)`. Timelines match React's (throttle a,b,c → a then c; debounce a,b → b); pending calls are cancelled on destroy | `trailing: false` |
| `@angular/cdk/drag-drop` 22.3 | **GO with bridge** | `e2e/spike-cdk-drag.spec.ts`, 6/6, clean on `--repeat-each=5` and again on `=3` after the snap-back test was tightened: no drag before 6 px (`CDK_DRAG_CONFIG` `dragStartThreshold: 6`), pointer reorder, axis lock when there is no group panel (React: `restrictToHorizontalAxis`; free with the group panel), separate drop lists per column group keep a column inside its group, a header dropped on a connected group panel reports the item and insert index (`event.currentIndex`) | threshold 2 px; no `cdkDropListLockAxis` |

### Bridges and findings for Phase 4

- **Keyboard dragging (CDK has none).** React uses dnd-kit's `KeyboardSensor` with `sortableKeyboardCoordinates`
  (Space picks a column up, arrows move it among its siblings, Space or Enter drops, Escape cancels) plus spoken
  announcements and screen-reader instructions. The Angular grid implements this itself on the header cells and
  group chips, calls the same move function as a pointer drop, and announces through the grid's live region with the
  same locale strings.
- **Drop outside the list snaps back.** *(Superseded 2026-12-19, see "Pointer drag past a column group" below: React does not snap back; `siblingCollision` drops on the nearest same-parent column wherever the pointer is let go.)* Drop handlers ignore a drop when `event.isPointerOverContainer` is false, as
  React snaps back. One spike run without this guard reordered a column dropped over another group; it couldn't be
  reproduced on purpose (without the guard, CDK snapped back in all 6 deliberate runs), so the guard stays and the Phase 4 header e2e
  runs with `--repeat-each`.
- **Axis lock depends on the group panel**: `cdkDropListLockAxis="x"` only when the group panel is off, as React
  switches between `'horizontal'` and `'free'`.
- **CDK sorts with transforms**; the DOM order changes only on drop. Its preview (a `popover` in the top layer) and
  placeholder are clones carrying the same attributes as the header, and the original element is detached while
  dragging: e2e locators must exclude `.cdk-drag-preview` / `.cdk-drag-placeholder` and measure before the drag.
- **`@tanstack/angular-table` schedules auto resets in a microtask** when the row model is read after a change. Tests
  settle (read, macrotask, `whenStable()`) before asserting.
- **Hotkeys in nested grids** (`hotkeys.contract.spec.ts`): for a key both a nested and its enclosing element bind,
  only the nested binding fires, whatever the `conflictBehavior`; a key only the enclosing element binds still reaches
  it from inside the nested one. So the port keeps React's `closest('[data-dg-detail]')` guard in the hotkeys `run`
  wrapper. `conflictBehavior: 'allow'` only silences the dev warning for a duplicate key on one target; both fire.
- **jsdom limits for the virtualizer**: virtual-core clamps scrolling to the element's real scroll range and measures
  rows with a `ResizeObserver`. Unit tests stub `clientHeight`/`scrollHeight` and use `resizeItem`; real measuring is
  checked in the browser.

The spike pages (`projects/docs/src/app/spike/`) and `e2e/spike-cdk-drag.spec.ts` stay as regression checks until
Phase 4's header, group-panel and virtualization e2e specs replace them. Phase 4b's `e2e/header-drag.spec.ts` replaced
the header tests; the group-panel and virtualization tests remain.

## Repro template

`projects/repro-template` is a CLI project that imports the **built** package (`paths` → `dist/datagrid`), so
`e2e/repro-template.spec.ts` catches a build that breaks the compiled library. It does **not** check the `exports`
map: `paths` resolves the folder through `types`/`module` and never reads `exports`. That is
`scripts/check-pack.mjs` (`pnpm check:pack`, run by `buildOutput.spec` after a build): it `npm pack`s `dist/datagrid`,
installs it into `.pack-check/node_modules` with no `paths`, and resolves every declared entry with tsc and esbuild. It
lives at the repo root, never under `projects/datagrid`, whose package.json is also named `@gridwise/angular` (bundlers
would self-reference it). A folder of a CLI
workspace can't be forked on StackBlitz alone, so its README starts from StackBlitz's Angular starter and the npm
package.

## Docs site (2026-12-18)

| Decision | React | Angular | Why |
| --- | --- | --- | --- |
| Page format | MDX with `<Example name>` | Markdown bundled as text (`loader: { ".md": "text" }`), rendered by `ngx-markdown`; `<gw-example name="X"></gw-example>` markers are split out and rendered as live components | Angular has no MDX; ngx-markdown is the standard Angular Markdown renderer |
| Code highlighting | Shiki (`github-light` / `github-dark`) at build time | Prism at runtime, GitHub light/dark token colours in `styles/prism.css` | ngx-markdown integrates Prism; Shiki would need a custom build step |
| Sanitizing | n/a (MDX compiles to components) | `[disableSanitizer]="true"` on page Markdown | Pages are this repo's own bundled files; Angular's sanitizer strips heading `id`s, which the table of contents needs |
| In-page links | `href="#id"` | Router links with `fragment`, scroll offset 80px (`ViewportScroller.setOffset`); "Skip to content" focuses `<main tabindex="-1">` on click | Under `<base href>` a bare `#id` resolves to the site root; the router scrolls with `window.scrollTo`, which ignores `scroll-padding-top` |
| Library version in header | `__LIB_VERSION__` define | `import pkg from '../../../datagrid/package.json'` | Typed, no build define needed |
| Unported pages | every nav page routed | a page is routed and linked only once its `.md` exists (`PAGES` / `hasPage`); `/` redirects to Getting Started until the home page is ported | The nav never shows a page that hasn't been ported |
| e2e server | `vite preview` at `/` | `e2e/pages-server.mjs` serving the `DOCS_BASE=/angular-gridwise/` build under that path, 404.html fallback with status 404, nothing outside the path | Angular needs `<base href>`, so the deploy path is where links break; React's Vite base doesn't have that failure mode |
| Dev server | Vite dev server | `prebundle.exclude: ["ngx-markdown"]` and `externalDependencies: ["marked-katex-extension"]` (development build) | Pre-bundling breaks ngx-markdown's optional KaTeX import (an uninstalled optional peer); see CLAUDE.md lessons |
| Example settings panel | theme/density picker | deferred to Phase 4 | Needs the grid's themes |

## Core port (2026-12-18)

| Decision | React | Angular | Why |
| --- | --- | --- | --- |
| Ported file names | `useGridHotkeys.ts`, `LocaleProvider.tsx`, `FilterChips.tsx`… | Same names (`.tsx` → `.ts`), even where the Angular file holds no hook or component yet | The drift check pairs files by path; renaming would turn every copy into an exemption |
| Hook files in Phase 2 | hook plus pure helpers in one file | Pure helpers only (`patch`); the hook's `inject*` port joins the same file in Phase 3. Constants only the hook uses stay, with an explained `eslint-disable` | Keeps React's helpers and key tables under the drift check now |
| TypeScript flags | `tsconfig.base.json`: `noUncheckedIndexedAccess` on, no `noPropertyAccessFromIndexSignature` | Same: `noUncheckedIndexedAccess` on, the Angular CLI's `noPropertyAccessFromIndexSignature` off | Verbatim copies must compile unchanged; Angular code gets React's stricter index checks |
| Lint of copied files | oxlint defaults | typescript-eslint, but for `same`/`patch` files (`scripts/drift-paths.mjs`) the stylistic rules are off, `_`-prefixed names may be unused and regexes may hold no-break spaces | Restyling the copies would break the drift check |
| Template-typed props | `ReactNode` / `ComponentType<CellEditorProps>` / `React.MouseEvent<HTMLElement>` | `TemplateRef<ctx>` with inline context types / `Type<unknown>` / DOM `MouseEvent` | Angular renders templates and components; no new exported names (user ruling, 2026-12-18) |
| Package version export | n/a | `GRIDWISE_VERSION` (Phase 1 placeholder) removed | React exports no version; the repro template shows `CONFIG_VERSION` instead |

## Headless port (2026-12-18)

| Decision | React | Angular | Why |
| --- | --- | --- | --- |
| Hook → inject function | `useDataGrid(options)`, `useGridConfig`, `useViews`… | `injectDataGrid(() => options)`, `injectGridConfig`, `injectViews`… in the same files (`patch`) | Angular's counterpart of a hook is an `inject*` function on signals (CLAUDE.md); the options function is read inside `computed`, so an `input()` signal or any signal passes straight through |
| Instance shape | a new object every render | one object whose members are getters over signals (`grid.rows`, `grid.config`, `grid.selection.count`…); methods read the current state when called | Same `DataGridInstance` interface as React; templates, `computed` and `effect` follow it with no `Signal` wrapper in the public type |
| Nullable internal results | `ServerGroupsApi \| null`, `TreeState \| null` from hooks | `Signal<… \| null>` from `injectServerGroups` / `injectTreeModel` (internal) | A getter can't be null and non-null at once; the instance unwraps them (`grid.serverGroups`, `grid.tree`) |
| Render-time state fixes | `setPage` while rendering (query change, shrinking data) | `linkedSignal` resets the page on a query change; an effect stores the clamped page (`pageIndex` shows it at once) | Angular has no render pass to set state in; the result is the same (`injectDataGrid.spec.ts`) |
| Table | `useTable` | `injectTable` from `@tanstack/angular-table`; `DataGridInstance.table` is its `AngularTable<GridFeatures, TData>` | Official adapter. It applies options in an effect, so table reads follow a change once effects flush (like React's next render) |
| Debounce/throttle | `useDebouncedCallback` / `useThrottledCallback` | `injectDebouncer` / `injectThrottler` `.maybeExecute` | The Phase 1 pacer bridge |
| Hook tests | Testing Library's `renderHook` / `act` | `tests/helpers/renderHook.ts` with the same shape (`result.current`, `rerender`, `unmount`, `act` flushes effects) | Twins stay line-for-line React's; `useX(args)` becomes `injectX(() => (args))` |
| UI-only hooks | `useGridVirtualizer`, `useRowDrag`, `useFillHandle`, `useStickyStacks`, `useRowGrouping` | Ported with the components in Phase 4 | They read DOM elements and component state; nothing headless uses them |
| Headless size budget | `{ useDataGrid }`, 46 kB | `{ injectDataGrid }`, 50 kB (measured 48.9 kB) | Measured like React (the named import, tree-shaken; Phase 1 measured `*` as a placeholder). The extra is `@tanstack/angular-table`'s adapter (16 kB minified: options store, flexRender, contexts) and `@tanstack/store`, which React's adapter doesn't carry; rule 10 keeps the official adapter. The grid's own code is the same size |
| Commands vs queries | every call runs during a render | Commands (`grid.actions.*`, selection `toggle`/`handleRowClick`, `tree.expandAll`, `setPagination`, editing commands) run `untracked`; queries (getters, `checkState`, `getAlign`…) stay tracked | An app `effect` that calls a command must not come to depend on the grid state the command reads, or its own write re-runs it forever; React's `useEffect(…, [deps])` runs once (whole-branch review, 2026-12-18) |

## Grid shell (Phase 4a, 2026-12-18)

| Decision | React | Angular | Why |
| --- | --- | --- | --- |
| Component API | `<DataGrid … onRowClick={…} emptyState={…} />` | `<gw-data-grid>` with one `input()` per prop under React's name (`columns` and `getRowId` required), outputs without `on` (`rowClick`, `columnPinningChange`…; multi-argument callbacks emit one object with React's parameter names), and `ng-template` directives `gwEmptyState` / `gwLoadingState` / `gwErrorState` (an input wins over content) | Approved public API (2026-12-18). Function props that return a value (`fetchPage`, `getRowId`, `cell`…) stay inputs, since an output can't return |
| Theme context | `<DataGridThemeProvider theme>` | `<gw-data-grid-theme [theme]>` (`display: contents`, like React's DOM-less provider) or `[gwDataGridTheme]` on an element of the app's (its box untouched) and `provideDataGridTheme(theme)` for route- or app-level providers | Angular's counterpart of React context is DI; the component form keeps the React shape |
| Lazy headless grid | `useDataGrid` in the component body | created on first use (at the latest `ngOnInit`) inside `runInInjectionContext` + `untracked` | `injectDataGrid` reads its options when created, and `input.required()` throws NG0950 during construction |
| Controlled checkbox | `<input checked onChange>` (React restores a controlled input after the event) | the browser toggles the box, and after the next render `Checkbox` writes `checked` / `indeterminate` back from the state | `preventDefault()` breaks Zone.js apps: change detection runs inside the click's dispatch, then the browser's undo of the prevented click overwrites what Angular wrote (`zone.spec.ts`) |
| Attribute selectors | each component renders its own `<div>` | internal components use attribute selectors (`<div gw-row>`, `<div gw-cell>`, `<div gw-group-cells>`…); the library lint allows `type: ['element', 'attribute']` | The DOM, ARIA and classes stay React's element for element; the stylesheet's child combinators (`.dg-row > div > div > .dg-cell`) would break with wrapper elements |
| UI context | `GridUiContext` (React context) | the `GRID_UI` token, provided by `DataGrid` (`@internal`); `props` is a `Signal` of React's props object | Ported components keep React's `props.x` reads |
| SSR test runner | `renderToString` inside Vitest | `pnpm test:ssr`: `vitest.ssr.config.ts` (node environment) renders with `renderApplication` against the built `dist/datagrid` (run `pnpm build:lib` first); `pnpm test` includes it | `ng test` always initialises TestBed's browser platform, and Angular's `setRootDomAdapter` keeps the first adapter (`_DOM ??= adapter`), so server rendering can't run in the same process |
| Server requests on the server | requests start in effects, which never run on the server | every effect that starts a request or calls the app runs only when `isPlatformBrowser` (`injectInfiniteRows`, `injectServerGroups`, `VirtualBody`'s near-end and `scrollEnd` checks, `GroupStatusRow`) | Angular's effects run during server rendering; without the guards SSR called `fetchPage` / `fetchGroups` and emitted `scrollEnd` (`ssr.test.ts`) |
| Zone.js | n/a | the library is zoneless-first; `zone.spec.ts` checks it under `provideZoneChangeDetection`. `zone.js` and `@angular/platform-server` are root devDependencies for those tests only | Apps that still use Zone.js are supported |
| Main size budget | `{ DataGrid }` | `{ DataGrid }`, 128 kB kept (measured 101.1 kB) | Measured like React, the named import; Phase 1 measured `*` as a placeholder |

## Grid chrome (Phase 4b, 2026-12-19)

| Decision | React | Angular | Why |
| --- | --- | --- | --- |
| Popover and dialog portal | `createPortal(panel, portal)` | `Popover` (and `ShortcutsDialog`) move their own host element into the grid's portal `<div>` and remove it in `DestroyRef.onDestroy`; attributes that feed inputs are bound (`[role]="'menu'"`) | Angular has no portal outlet in the grid's tree; a moved host isn't removed with its view, and a static attribute also lands on the host |
| Grid hotkeys | `useGridHotkeys` on `@tanstack/react-hotkeys` | `injectGridHotkeys(root, scroll, options, handlers)` in the same file on `injectHotkeys` (`patch`), React's `ignoreInputs` choices and `[data-dg-detail]` guard; every action runs `untracked` | The official Angular adapter; commands mustn't subscribe the effect that registers them |
| Toolbar template | `toolbar={(defaultToolbar) => …}` | `[toolbar]` input or `<ng-template gwToolbar let-toolbar>` (`DataGridToolbar`, context `{ $implicit: TemplateRef }`, place it with `ngTemplateOutlet`); the input wins over the template. With `showToolbar` false the context is an empty template | Approved public API (2026-12-18); a render prop becomes a template with the built-in toolbar as context |
| Column drag (pointer) | dnd-kit `DndContext`, `PointerSensor` (6 px), `siblingCollision`, `DragOverlay` | `@angular/cdk/drag-drop`: `dragStartThreshold: 6`, one `cdkDropList` per header row's run of siblings (a `<div class="flex">` wrapper) and per sidebar tree level, the label pill as `cdkDragPreview` (`previewContainer: 'parent'`, so theme variables apply), `cdkDropListLockAxis` x (y in the sidebar); a drop outside its list lands at the nearest same-parent column (the bridge, below); Escape cancels (a capture-phase `keydown` listener while the drag runs, which ends a mouse drag with the `mouseup` CDK waits for) | CLAUDE.md rule 10. CDK has no Escape for pointer drags (final review). The `gwColumnDnd` directive sits on an `<ng-container>` so it adds no element |
| Column drag (keyboard) | dnd-kit `KeyboardSensor` with `sortableKeyboardCoordinates` and its announcements | `ColumnDndContext.keydown`: Space picks up, arrows move over the column tree's visible siblings in screen order (pinned start, center, end; RTL-aware), Space or Enter drops through the same `moveColumn` and focus follows the column (by `data-col-id` when it lands in another pinned region), Escape, moving focus away or the header going away cancels; React's dnd-kit strings (English, as in React) in a live region and the instructions as `aria-describedby`, both in the grid's portal | CDK has no keyboard dragging (Phase 1 finding) |
| Pointer drag past a column group | `closestCenter` among all same-parent columns, whatever their header row | done (2026-12-19): a drop outside the column's own list goes to `ColumnDndContext`'s bridge, React's `closestCenter` among this context's same-parent, movable, non-system draggables (marked `data-dg-dnd`; React disables those droppables), from the dragged column's start centre (CDK's placeholder) moved along the drag axis plus the grid's own scrolling since the start | Was a recorded gap; `e2e/grid.spec.ts` "dragging a group moves all its children" now passes, plus `e2e/header-drag.spec.ts` |
| Pointer drag across pinned regions | dnd-kit's one `DndContext` finds the nearest same-parent column by position, so a header dragged from the center over a pinned one lands there | done (2026-12-19): the same bridge measures siblings in every region, and `moveColumn` pins a top-level column to the side it lands on | `e2e/pinned-drag.spec.ts` |
| `cdkDrag` markup | — | inline inside its `cdkDropList`, never from a shared `ng-template` declared elsewhere | A directive in a template resolves DI where the template is declared: header cells from an outside template got no list and CDK dragged them freely (`ColumnDrag.spec.ts` checks `dropContainer`) |
| Inputs reset in code | controlled `value` | the search box and the views name box also clear `el.value` when they reset | A `[value]` binding skips `'' → ''` when no render ran since typing (`Sidebar.spec.ts`, the search Escape twin) |
| Docs styles | the docs import `@gridwise/react/styles.css` | the docs build lists `projects/datagrid/src/styles.css`; its initial-bundle warning rises from 500 kB to 511 kB (measured 509.75 kB, rule: overage rounded up + 1 kB) | Grid pages (the e2e test page now, the examples in Phase 5) need the grid's theme utilities |
| e2e test page | the docs examples | `__spike/grid` (unlisted), a grouped-column grid with the sidebar open, for `e2e/header-drag.spec.ts` | The examples land in Phase 5; jsdom can't lay out a drag |

## Rows (Phase 4c, 2026-12-19)

| Decision | React | Angular | Why |
| --- | --- | --- | --- |
| Group panel chips | dnd-kit `SortableContext` of chips with `KeyboardSensor` | the chip list is one `cdkDropList` (`cdkDropListOrientation="mixed"`, since chips wrap), each chip `cdkDrag` with its label as `cdkDragHandle` and a `*cdkDragPreview`; a keyboard bridge on the label (Space lifts, arrows move, Space or Enter drops, Escape or blur cancels) with React's announcements through the shared `injectDndRegion` live region; no slide animation while a chip is moved by keyboard | CLAUDE.md rule 10; CDK has no keyboard dragging (Phase 1 finding) |
| Header dropped on the group panel | one `DndContext` around headers and panel; `onHeaderDrop` with the panel as a droppable | the panel is not a CDK list for headers: the `gwColumnDnd` container wraps the panel and the header rows, its axis is `free` while the panel shows, and a header let go outside its list with the drop point inside the panel (`pointInside(panelEl)`) calls React's `onHeaderDrop(id, GROUP_PANEL_ID, rect)`; `groupInsertIndex` picks the slot among the chips | Connecting the header lists to the chip list would let CDK sort headers into the chips (and chips into headers); the drop point is what React's collision uses too. Difference: React's `groupInsertIndex` gets the header's translated rect (its centre), Angular the pointer, so a wide header grabbed near its edge can land one slot apart; the same holds for a chip dragged out of the panel |
| Pinned rows | `PinnedRows` builds its own core-only `useTable` | `[gw-pinned-rows]` owns a small `injectTable` too over the pinned data with the grid's columns and layout, in sticky blocks (`data-dg-sticky="top"` / `"bottom"`); the header renders from an `ng-template` into the top block | As React: pinned rows must not enter the main row model (sorting, filtering, selection, export) |
| Detail template | `renderDetail(row)` render prop inside `CellErrorBoundary` | `renderDetail` input, a `TemplateRef<{ $implicit: GridRow }>`, created in a `ViewContainerRef` inside a `try` (its first render shows `locale.renderError` when it throws); a new row object only updates the view's context, so a panel's inputs and focus survive a refresh. Or `<ng-template gwDetail let-row>` (`DataGridDetail`, approved public API 2026-12-19; context `{ $implicit: GridRow }`, row type `any` by default since nothing names it; the input wins over the template) | Angular has no error boundaries; a binding that throws after the first render goes to Angular's `ErrorHandler` |
| Row drag | `useRowDrag` with effects keyed on "a row is held" and "a pointer drag runs" | `injectRowDrag` on signals: the window listeners (keydown, pointerdown, focusin, capture), the autoscroll frame and the body cursor are attached and removed where the state changes, and `DestroyRef` removes them, and any document mouse listeners, if the grid goes away mid-drag; a held row or its target that leaves the rows ends the drag with no drop | No effect timing gap between lifting a row and its first key; a destroyed grid leaves nothing behind (`RowDragLifecycle.spec.ts`) |
| Row drag preview | `createPortal` into the grid's portal | `[gw-row-drag-preview]` moves its host into the portal and removes it on destroy (as `Popover`) | Theme variables apply inside the grid root |
| Live region | `<Announcer ref={announcerRef} />` handed to editing | `DataGrid` connects its `Announcer` to `editing.setAnnouncer` in an effect; row drag speaks through `editing.announce` | It was rendered but never connected before row drag used it |
| Server rendering | React effects don't run on the server | `injectRowDrag` and `Announcer` cancel an animation frame only when one is pending | Their destroy hooks run on the server too, where `cancelAnimationFrame` doesn't exist (the new SSR case caught it for every grid) |
| e2e test page | the docs examples | `__spike/rows` (unlisted): a flat grid with `rowDrag`, or a tree with `?tree=1`, for `e2e/row-drag-pointer.spec.ts`; `__spike/grid?groupPanel=city,age` for `e2e/group-panel.spec.ts` | The examples land in Phase 5; jsdom can't lay out a drag |
| Bundle budget | — | `DataGrid (all features)` rises from 128 kB to 135 kB (measured 133.62 kB: overage 5.62 kB rounded up + 1 kB) | The pager, pinned rows, group panel, master-detail and row drag |

## Editing (Phase 4d, 2026-12-19)

| Decision | React | Angular | Why |
| --- | --- | --- | --- |
| Nested grids with the same row ids (React finding) | `scrollRef.querySelector('[data-row-id="…"] …')` and `closest('[data-row-id]')` | `ownElement(scrollEl, selector)` (`components/rows.ts`) keeps only matches whose nearest `[role=grid],[role=treegrid]` is this grid, for focus, the focused-cell effect, row-drag refocus and the ContextMenu anchor; row drag's `targetAt` ignores rows of a nested grid | Fixed with approval (2026-12-19): in React, ArrowDown from outer row 1 focused a nested grid's row 2, and drops landed on nested rows |
| `rowDrag` turned off mid-drag (React finding) | the drag keeps its window key handler | `injectRowDrag` ends the drag, with no drop, when `enabled` turns false | Fixed with approval (2026-12-19): React swallowed every key until Tab, Escape or a click |
| Group panel drop announcement (React finding) | `Dropped column X at __group_panel__.` | `Dropped column X on the group-by panel.`, the wording of React's own drag-over message | Fixed with approval (2026-12-19): the panel has no label, so React spoke its id |
| Detail panel row number (React finding) | `detailPanel(headerRowCount + index + 1)` | adds the pinned top rows and the page offset, as the row's `aria-rowindex` does | Fixed with approval (2026-12-19): with pinned rows or on page 2+, React's panel named a different row than the one a screen reader announces |
| Cell editor | `CellEditor` renders `meta.editor` (a component) or a built-in input | `[gw-cell-editor]`: a custom editor through `NgComponentOutlet`, given only the `CellEditorProps` inputs it declares (`reflectComponentType`), or a built-in `<input>`/`<select>`; the draft is written to `el.value` in an effect | A component's signal inputs replace React's props; Angular throws on an input the component doesn't declare. The `[value]` binding lesson (CLAUDE.md, 2026-12-18) applies to drafts reset by Escape |
| Paste listener | `useEffect` on the scroll element | an effect on `scrollEl` (browser only); the `hotkeys.bindings.paste` warning has the `[angular-gridwise]` prefix | CLAUDE.md conventions |
| Fill handle | `useFillHandle` with an effect keyed on "dragging" for its document listeners | `injectFillHandle` on signals: `start` attaches the document mouseup and the capture keydown, and every end (mouse up, Escape, destroy) removes them | A grid destroyed mid-drag leaves nothing behind (`EditingLifecycle.spec.ts`) |
| Cell menu | `<CellMenu>` rendered by `DataGrid` | `<gw-cell-menu>` with a `computed` item list over `<gw-menu>`; group rows open it too (React's `GroupRow`) | As React |
| e2e test page | the docs examples | `__spike/rows?edit=1`: an editable name column with `fillHandle`, for `e2e/fill-handle.spec.ts` | The examples land in Phase 5; jsdom can't drag the handle |
| Bundle budget | — | `DataGrid (all features)` rises from 135 kB to 139 kB (137.25 kB after the fill handle: overage 2.25 kB rounded up + 1 kB; 138.12 kB with the cell menu) | Cell and row editors, paste, the fill handle and the cell menu |
| Docs bundle warning | — | the docs build's initial-bundle warning rises from 511 kB to 514 kB (measured 512.42 kB: overage 1.42 kB rounded up + 1 kB) | The docs bundle the library from source, so editing grows it too |
| Editor blur on removal | React ignores events during its commit | the editor's blur commit waits a microtask and is skipped when its host has left the DOM | Chromium fires blur when it removes the focused editor (its row scrolled out of the virtual window), and Angular removes a view's DOM before its listeners: the draft was saved and the editor closed (final review; `e2e/editing-scroll.spec.ts`) |

## Angular Query adapter and `ng add` (Phase 4e, 2026-12-19)

| Decision | React | Angular | Why |
| --- | --- | --- | --- |
| Adapter shape | `useGridInfiniteQuery(options)` returns `{ dataSource, gridProps, query }` to spread onto `<DataGrid>` | `injectGridInfiniteQuery(() => options, injector?)` returns `{ dataSource: Signal, gridHandlers, query: Signal }`; bind `[dataSource]="q.dataSource()"`, `(sortChange)="q.gridHandlers.sortChange($event)"`, `(filterChange)="q.gridHandlers.filterChange($event)"` | Spec §5.1. An options function is how `injectInfiniteQuery` takes options, so signals read in it re-key the query; Angular has no prop spreading, so the handlers match the outputs' payloads |
| Injector | — | an optional `injector` runs `injectInfiniteQuery` inside `runInInjectionContext` | `@tanstack/angular-query` 5.108 has no `injector` option; outside an injection context without one, it throws NG0203 like any `inject*` |
| Next-page guard | reads `hasNextPage` / `isFetchingNextPage` from the render | reads them live from the query signals when called | The grid can call `fetchNextPage` twice before the `dataSource` signal recomputes; a snapshot would fetch the page twice |
| Adapter budget | — (React has none) | `Angular Query adapter` 2 kB (measured 779 B: rounded up + 1 kB) | Keeps the optional entry from pulling in grid code |
| `ng add` | — | `ng add @gridwise/angular [--project <app>]` adds `@gridwise/angular/styles.css` to the app's build styles, and to the test target's when it lists styles; once; several apps need `--project`; libraries are refused | Spec §5.5 |
| Schematic build | — | TypeScript in `projects/datagrid/schematics`, compiled to CommonJS (`"type": "commonjs"` there) by `scripts/build-schematics.mjs` in `build:lib`, collection named by the package's `schematics` field | Angular's "Schematics for libraries" guide; the library's ESM build doesn't compile schematics |
| Schematic dependencies | — | the factory imports only types and edits `angular.json` through the `Tree`; `@angular-devkit/schematics` and `@schematics/angular` are root dev dependencies (types and tests) | The CLI redirects `@angular-devkit/*` requires only for first-party packages; a third-party schematic that requires them fails under pnpm `hoist=false` or Yarn PnP (final review) |
| Server rendering | — (React Query fetches in effects, which don't run on the server) | the adapter fetches on the server too: Angular Query runs its observer there and holds the render until page 0 arrives; the grid's own `fetchPage` path stays browser-only | TanStack Angular Query's SSR model (pages travel to the client with `withHydration`); a `fetchPage` that needs the browser should check `isPlatformBrowser` or use an absolute URL. Documented on `injectGridInfiniteQuery` |
| Schematic tests | — | `pnpm test:schematics` (in `pnpm test`): `SchematicTestRunner` against `dist/datagrid/schematics`; `check:pack` loads the installed package's factory | They test the files the package ships, like `test:ssr` |

## Feature docs (Phase 5a, 2026-12-19)

| Topic | React | Angular | Why |
| --- | --- | --- | --- |
| Example card | `<Example>` in MDX: a live preview and its source, read with Vite's `?raw` | `<gw-example name title>` markers in the Markdown, split out by `split-examples.ts`; the card (`example.ts`) loads the component and `ExamplePreview` lazily and shows the source from an extensionless `import('./x', { with: { loader: 'text' } })` | ngx-markdown renders plain HTML, not components; the Angular builder has no `?raw`. Lazy previews keep the library out of the initial bundle |
| Preview theme | `<DataGridThemeProvider>` around the preview | `<div gwDataGridTheme [theme] [colorMode] [attr.dir]>` in the same template as the `ngComponentOutlet` | A provider in a wrapper's template never reaches projected content: DI follows where content is declared |
| Example selectors | — (React components have no selectors) | `gw-ex-<kebab-name>` | `gw-cell-menu` and `gw-header-menu` already belong to the library |
| Mock API and helpers | `mockApi.ts`, `columns.ts`, `toolbar.ts` | `mock-api.ts`, `columns.ts`, `toolbar.ts`, copied with Angular file names | Same data and latency, so pages show the same rows |
| Query client | `QueryClientProvider` around the docs app | `provideTanStackQuery(() => new QueryClient())` in `app.config.ts` | The Angular counterpart; the InfiniteReactQuery example needs it |
| Props tables | `<PropsTable of="X" />` from a generated JSON | `<gw-props-table of="X">` markers, rendered once the API generator is ported (5b) | The generator is its own task |
| A grid per mode (EmptyLoading) | `key={mode}` | `@for (m of [mode()]; track m)` | Angular's way to recreate a subtree when a value changes |
| A select bound to state (ExternalControls) | `<select value>` | `[selected]` on each `<option>` | `[value]` on a select is written before a new option renders, so a just-saved view showed as "No view" (found by its e2e twin) |
| e2e twins and frames | React renders a click synchronously | three twins wait for the UI before their next step (the menu opens, the menu closes, the cell's roving tabindex); the assertions are React's | Zoneless Angular renders on the next frame |
| Docs bundle warning | — | 514 → 527 kB (card, settings), → 573 kB (batch A, Angular Query client), → 576 kB (measured 574.96 kB) | The size rule: overage rounded up + 1 kB |

## Advanced, API and guide docs (Phase 5b, 2026-12-19)

| Topic | React | Angular | Why |
| --- | --- | --- | --- |
| API tables | `apps/docs/scripts/generate-api.ts` (TypeScript 5 compiler API) → `generated/api.json`, `<PropsTable of only exclude>` | `scripts/generate-api.mjs` (the workspace TypeScript, run by `pnpm api` before `dev` and `build`) → `projects/docs/src/generated/api.json` (committed; `test:scripts` fails when it is stale), `<gw-props-table of only exclude>` markers rendering `PropsTable`, whose data loads lazily | Same source of truth; the drift test replaces React's regenerate-on-build only |
| Inputs and outputs tables | `DataGridProps` (props and `on…` callbacks together) | two extra entries read from `DataGrid.ts`: `DataGridInputs` (each `input()`, under its alias) and `DataGridOutputs` (each `output()` with its payload), described by their own JSDoc or else by the `DataGridProps` member they stand for | Angular users bind inputs and outputs, not props; the API pages say "Inputs", "Events" (outputs) and "Grid methods" |
| Markers | exact `<Example name title>` | attributes in any order; a marker that can't be read renders an error and fails `pages.spec.ts` (5a review) | No silent empty spots |
| Advanced badge | `<AdvancedBadge />` component | the same span inline in the page's h1 | Markdown renders HTML |
| Detail panels in examples | render props with their own components | `gwDetail` templates; panel components load with a `resource` keyed on the row id, and form drafts are `linkedSignal`s of the row | Angular's equivalents of an effect and local state |
| Changelog, versioning, contributing | React's package history and repo links | written for `@gridwise/angular` 0.1.0 (from the changesets), this repo's links, and a React → Angular vocabulary table | React's upgrade notes describe a package Angular users never had |
| Performance page | mentions the repo's `bench/` CI job | sentence dropped | This repo has no bench job |
| Fast typing into a new editor | the editor renders in the key's own event | keys that reach the active cell after the typed character that opened a text, number or date editor, before it renders, are appended to its draft (`DataGrid.isTypeAhead`); editors opened with Enter, F2 or Tab, custom and select editors, and keys on other cells are untouched | Found by the editing twin ("Zoe" became "Z"); a barcode scanner types that fast. `TypeToEdit.spec.ts`, patch changeset |
| URL recipe | `setSearchParams(…, { preventScrollReset: true })` | `router.navigate([], { queryParams, replaceUrl: true, scroll: 'manual' })` | The docs router restores scroll on every navigation; found in the 5b review, `e2e/recipes.spec.ts` |
| API data in CI | built on every build | `pnpm build` regenerates `api.json`, then CI runs `git diff --exit-code` on it | Running the drift test after the build compared a fresh file with itself (5b review) |
| Docs bundle warning | — | 576 → 582 kB (props table and parser), → 586 kB (registry), → 588 kB (measured 586.30 kB) | Size rule. `@defer` around the table made the bundle larger (583.99 kB) |

## Landing page and playground (Phase 5c, 2026-12-19)

| Topic | React | Angular | Why |
| --- | --- | --- | --- |
| Home page | `pages/index.mdx` renders `<Overview/>` | the `''` route loads `overview/overview.ts` lazily (layout `full`); `hasPage('')` is true so the sidebar lists Overview | Keeps the grid out of the initial bundle |
| Landing stylesheet | `overview.css` imported by `Overview.tsx` | copied verbatim to `styles/overview.css`, imported by `styles.css` | Component styles are budgeted at 4 kB; a lazy `<link>` would flash unstyled on the first page visitors see |
| `LazyMount` | children, rendered once near the viewport | an `<ng-template>` child (`contentChild(TemplateRef)`) | Projected components are created even while `<ng-content>` is hidden, so children would mount at once |
| `Reveal` | wrapper component with an `as` prop | `gwReveal` directive (and a host directive on the bento card) | Keeps each section's own element |
| Custom cells (live market, styled showcase) | JSX in `cell` | small components through `flexRenderComponent` with inputs | FlexRender updates the inputs of the same component in place, so the price flash still fires per tick |
| Hero and copy | "React data grid", "React Query support" | "Angular data grid", "Angular Query support"; the feature tour says "Grid methods" and "inputs" | Framework names |
| Size card | React's measured kB | this package's `pnpm size` (138.1 / 49.3 / 4.0 kB), "Angular excluded" | Real numbers for this package |
| Comparison table | GridWise, AG Grid Community, MUI X (free), TanStack Table | MUI X dropped (React-only); AG Grid sources point at `/angular-data-grid/` | Only grids an Angular app can use |
| Install tabs | `npm install @gridwise/react` … | `… @gridwise/angular @angular/cdk`; Getting Started keeps `ng add` first | `@angular/cdk` is a peer Yarn doesn't install |
| Playground code | JSX props | an Angular template with bindings (`CodeBlock` gains `lang="html"`, Prism's built-in markup) | What an Angular user pastes |
| Docs bundle warning | — | 588 → 618 kB (measured 616.55 kB: ~22 kB CSS, ~6 kB JS) | Size rule |


## Parity sign-off (Phase 6, 2026-12-19)

| What | React | Angular | Why |
| --- | --- | --- | --- |
| Visual-parity report | — | `pnpm report:visual-parity` (`scripts/visual-parity.mjs`, `pngjs` + `pixelmatch`, dev-only): each Angular baseline against React's at the pin, over the area both share; a non-blocking step in the CI drift job writes it to the job summary | Spec §5.4. Angular's own baselines stay the gate |
| Visual-parity review | — | Reviewed 2026-12-19: 0.64–1.07% of pixels differ in light modes and shadcn, 2.21–2.71% in the other dark modes. The images show the same grid: the differences are text anti-aliasing on rows below the first (fractional row offsets), the source file name (`theming.ts`) and the right edge, where React's section is 224 px wider (Angular's page has its table of contents) | No visible difference to fix |
| First npm release | — | `0.2.0` as a 0.x partial release before the sign-off, on the user's request; `"private"` removed, the docs' "not on npm yet" banner removed | Released on request (2026-12-19) |
| Stored layout on the server | `useEffect` loads storage only in the browser | the config and views loads are browser-only effects (`isPlatformBrowser`), so the server HTML shows the default layout and `hydrated` stays false, as in React | An app adapter may do I/O (Phase 6 review: an adapter was read and `configChange` emitted during SSR) |
| Header drop outside its list | — | lands at the nearest same-parent column (React's behaviour); two Angular-only e2e tests that asserted a snap-back (over another group, below the header row) now assert React's result | Parity: the Phase 1 spike's "React snaps back" was wrong |
| `ng add` and `@angular/cdk` | — | adds `@angular/cdk` at `^<major>.0.0` of the app's `@angular/core` (core and CDK patches aren't in lockstep) when `package.json` lacks it, and schedules the CLI's install (the `node-package` task configuration, no devkit import) | Yarn classic doesn't install peer dependencies |

## Docs SEO and framework switcher (2026-12-21)

| Topic | React | Angular | Why |
| --- | --- | --- | --- |
| Per-route HTML, sitemap, 404 | Vite plugin `apps/docs/scripts/seo-pages.ts` (`writeBundle`) | `scripts/seo-pages.mjs`, run by `pnpm build` after `ng build docs`; it imports `nav.ts` through Node's type stripping (Node ≥ 22.18) | The Angular CLI has no plugin hook. Every build (CI, e2e, deploy) gets the files |
| Page descriptions | first prose blocks of the `.mdx` | same rule on the `.md`, with fenced code removed before splitting into blocks; a nav page without a Markdown file fails the build | A code block with blank lines split into pieces that looked like prose |
| Prerender | `apps/docs/scripts/prerender.ts` over `vite preview` | `scripts/prerender.mjs` over `e2e/pages-server.mjs` (GitHub Pages behaviour); blocks off-site requests and marks `.gw-reveal` sections visible in the snapshot | Live npm/GitHub counts would be frozen at deploy time; without JavaScript, faded-out sections would stay invisible |
| Keeping the prerendered page on boot | preload the first MDX module, render it without `Suspense` | `main.ts` loads the first page's Markdown (or the overview chunk) before `bootstrapApplication`; `MarkdownPage` renders an already-loaded page at once (`loadedPage`), and `loadOverview` returns the cached class | Angular clears `<gw-root>` when it creates the root component; with nothing left to load the first render lands before the next paint. Chromium resolves even a repeated `import()` in a later task, which painted an empty home page for two frames. `withEnabledBlockingInitialNavigation` was tried and dropped: it hangs `TestBed` (no bootstrap listener) |
| Critical CSS | Vite: one blocking stylesheet | `inlineCritical: false` for the docs production build | Beasties inlines the CSS of the *empty* `index.html` and loads the rest async, so prerendered content flashed unstyled |
| Titles and canonical link | `useEffect` in `DocLayout` | route `title`s from `pageTitle` and a `TitleStrategy` (`page-title.ts`) that also sets the canonical link | The router's own title mechanism |
| `.html` URLs | rewritten in `main.tsx` before `createBrowserRouter` | rewritten in `main.ts` before `bootstrapApplication` | The router reads the URL for its initial navigation |
| Framework switcher | `FrameworkSwitcher.tsx`; current framework is a `<Link>` | `site/framework-switcher.ts`; the current framework's entry is a plain link to this page that only closes the list on a plain click. Focus leaving to nothing (a click on the list's own text) doesn't close it; outside clicks close it through the `pointerdown` listener | Smaller template; React closed the list when its label was clicked |
| Framework marks | JSX `<circle>`/`<ellipse transform>` per mark | each mark as a list of paths (`site/framework-icon.ts`), still a `Record<FrameworkId, …>` | One template draws every mark; a missing mark still fails to compile |
| Getting Started note | `<OtherFrameworks />` in MDX | `<gw-other-frameworks></gw-other-frameworks>` marker (`splitExamples`) | Pages are Markdown with markers |
| e2e server | `vite preview` | `e2e/pages-server.mjs` serves `<path>.html` for an extensionless path, as GitHub Pages does; the smoke test now requires 200 for every page | Deep links no longer answer 404 |
| Docs bundle warning | — | 618 → 629 kB (measured 627.07 kB: the switcher, icons, frameworks data, page descriptions and title strategy, ~11 kB JS) | Size rule |

## Shared logic in `@gridwise/core` (2026-12-26)

- **The framework-free modules moved to `@gridwise/core`**, which the React, Vue, Svelte and Angular packages depend on, so a fix is made once. Their tests moved too. The public API, the types and the built CSS are unchanged. What moved and why is in [`core-gridwise`](https://github.com/normanaranez/core-gridwise/blob/master/docs/DECISIONS.md).
- **`types.ts` stays here.** Core has its own copy of the framework-free types; `coreTypes` checks that the two are identical.
- **Files typed with TanStack Table stay here** (`core/columns.ts`, `core/features.ts`, `features/grouping/toggleGroup.ts`, …): the adapters pin `@tanstack/table-core` to different exact versions.
- **The drift check covers only files still copied from React.** The pinned React commit didn't move; the regenerated patches add the changed imports.
- **Moved files are `exempt` in `scripts/core-drift.json`**, since every React file at the pin must be listed.
- **`write-excel-file` is now core's dependency**, still loaded on the first Excel export (`@gridwise/core/export-excel`). `@gridwise/core` replaces it in `allowedNonPeerDependencies` and in the root `devDependencies`.

## Size and fit parity (2026-12-26)

The pin moved to `e57b2a9`: React's #66, #68 and #70.

| What | React | Angular | Why |
| --- | --- | --- | --- |
| `width` and percentage heights | Styles on the grid's root | The root, plus `--dg-host-width`/`--dg-host-height` on `<gw-data-grid>` for percentages; the root then fills the element | The element sits between the container and the root, so the root's percentages never reached the container |
| How the element gets its size | — | A `:where(gw-data-grid)` rule in `styles.css` (now a drift `patch`), not an inline style | An app that sizes the element with a class keeps its size |
| Default width | `100%` | The room left in the container (`stretch`, or its prefixed names, else `100%`) | A margin on the element would make `100%` overflow the container |
| `innerWidth` | A function in `DataGrid.tsx` | From `@gridwise/core` | Shared by the four grids |

## Fixes shared by the four grids (user, 2026-12-26)

- **A pending layout save is flushed on unmount.** The pacer cancels pending calls by default, so a change made in the last 300 ms was lost. The config save passes `onUnmount: (d) => d.flush()`; the other debounced calls (filters, search, sizing callbacks) still cancel.

## Renaming columns (user, 2026-12-26)

- **Users rename a column from the header menu or with `F2`, only with `columnRenaming`.** It is off by default, so existing grids don't change. There is no double-click: a click on a header already sorts.
- **The title is layout: `config.columnLabels`**, so storage, saved views and undo work without more code. The column's id never changes. `getLabel` returns the new title, so menus, filters, exports and announcements use it.
- **The rules are in `@gridwise/core`** (`setColumnLabel`, `mergeConfig`): a saved layout without `columnLabels` restores the original titles, and doesn't keep the current ones.
- **A header that is the app's own component can't be renamed** unless `meta.renamable` is `true`, because the title replaces its content.
- **`RenameInput.ts` takes focus after the next render**: the closing menu gives focus back to its button first, which would blur the text box and end the rename.
- **The size limit for all features moved from 139 kB to 141 kB** (measured 139.98 kB, rounded up, plus 1 kB), and the docs' initial-bundle warning from 629 kB to 631 kB (measured 629.40 kB: overage rounded up + 1 kB).

## Dates, copying and accents (user, 2026-12-26)

- **The logic is in `@gridwise/core` 0.3.0** (its D16–D19): local dates in copies, CSV and Excel; copying follows `meta.exportValue`; `min` and `max` of dates.
- **The three searches ignore accents** (quick search, set filter list, column list) through core's `toSearchText`. Column text filters still tell accents apart, because servers copy their semantics.
- **The tree column's `exportValue` is marked `exportOnly`**, so a copied name doesn't get the indentation that exports have.

## Continuing a series (user, 2026-12-26)

- **`fillHandle` takes `'series'`**; `true` still copies, so nothing changes on upgrade. The rules are in `@gridwise/core` 0.4.0 (its D20).
- **`Mod+D` always copies**, as in Excel.
- **The headless size limit moved from 50 kB to 52 kB** (measured 50.27 kB, rounded up, plus 1 kB): the series rules come with cell editing.

## Ready-made languages (user, 2026-12-27)

- **`de`, `fr`, `es`, `ja` and `ar` are re-exported from `@gridwise/core` 0.5.0** (its D21), next to `en`, from the main and headless entries.
- **The texts for dragging columns are locale strings.** They were hard-coded in English; the English wording is the same.
- **The sidebar's column grips say `sortable`** (`columnItemRoleDescription`), as in React; they said `draggable`.
- **The sidebar's pin menu is at most 96 px wide.** Its German, French and Spanish texts left one or two letters of each column's name.

## Selection summary (user, 2026-12-27)

- **`showSelectionSummary` is off by default**, so nothing changes on upgrade. What counts and how it is worded are in `@gridwise/core` 0.6.0 (its D22).
- **It isn't a live region** (`aria-live="off"` inside the status bar): it changes with every cell a range grows by, which a screen reader would read out each time. The text can still be read by moving to it.
- **The size limit for all features moved from 141 kB to 143 kB** (measured 141.66 kB, rounded up, plus 1 kB).

## Filter editor draft (user, 2026-12-27)

From the approved design for two-condition filters in `core-gridwise` (step 1).

- **The filter editor keeps a draft.** The grid stores only finished filters, so a condition chosen before its value was lost: the menu showed it while the grid filtered by the default one. `ColumnFilter` now holds what the user entered and sends the grid only a changed filter. The draft goes when the filter changes from elsewhere, when the popup closes and when its sidebar section is collapsed.
- **Sidebar filter sections no longer follow the filter both ways.** A section opens when its column gets a filter; after that only the user closes it. Before, emptying the value closed the section in the middle of an edit.

## Two conditions in one filter (user, 2026-12-27)

- **`filterConditions` is 1 by default**, so nothing changes on upgrade. The format, matching and texts are in `@gridwise/core` 0.7.0 (its D23), and the design is in its `docs/superpowers/specs`.
- **The option only controls what the editor offers.** A filter that already has `more` is always applied, described and editable; otherwise a saved view could filter by something nobody can see.
- **A column with its own `filterFn` isn't offered a second condition** when the grid filters, because the function doesn't know `more`. With server filtering and tree data the function isn't used.
- **An offered block nobody has touched has no "Remove condition"**: there is nothing to remove.
- **The popup is placed again when its size changes**, because the editor grows while it is open.
- **While it is open, the popup keeps its side of the header as long as it fits there**, so typing in a filter list doesn't make it jump.
- **Text still waiting in the floating filter is dropped when a filter with several conditions arrives**, because it would erase the other conditions.
- **The size limit for all features moved from 143 kB to 145 kB** (measured 143.14 kB, rounded up, plus 1 kB).

## Date presets (user, 2026-12-27)

- **`dateFilterPresets` offers today's three by default**, so nothing changes on upgrade, and a server never gets a preset it doesn't know. The presets, the menu's order and the texts are in `@gridwise/core` 0.9.0 (its D25).
- **The option only controls what the editor offers.** A preset in use always filters, shows in the chip and is in the menu.
- **Chips and the floating row show a date only for conditions that use one**, and a date typed in the floating row replaces a preset. The editor keeps the date when a preset is picked from the menu, so that going back doesn't lose it.

## Export options (user, 2026-12-27)

- **`exportDefaults` applies to every export, so the toolbar, the cell menu and `exportData` write the same kind of file.** Its `format` and `scope` only preselect the export menu: "Export CSV" always writes a CSV. Merging, picking columns, the CSV format and the sheet name are in `@gridwise/core` 0.10.0 (its D26).
- **The export menu has no new choices.** An app that wants them offers its own buttons.
- **The menu's rows are worked out, not stored:** what the user picked, else the default, else the usual ones, as long as the menu offers it. So a default of "selected" does nothing while no row is selected.
- **After "select all" across pages, the selected rows are fetched with `fetchAllForExport`,** minus the unticked ones and those `isRowSelectable` rejects. Not with server grouping or tree data: unticking a group excludes only its loaded rows, so its other rows would end up in the file. Without that function only the loaded rows can be written, as the docs say.

## React's fixes of 2026-12-30 (user, 2026-12-30)

- **`./headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions.** They were types only, as in React before its #99.
- **The provider's `density` is the density a grid starts with.** The grid's own `initialConfig`, a saved layout and the user's choice win. It had no effect before, as in React before its #99.
- **Already right here:** Space on a focused header leaves the row selection alone, and the "select all" box keeps its mixed mark. React needed fixes for both; `components/HeaderAndSelectAll` pins them.
- **The React pin moved** the same day, see the next section.

## The React pin moved to 4.16.0 (user, 2026-12-30)

- **The port follows React at `c33b8fa` (4.16.0)**, before that `e57b2a9` (4.7.1). Every change to React's library source between the two was compared with this repo. Its features and fixes had been ported as React released them, so no behaviour was missing.
- **Every React test has a twin with the same file name and title.** The tests in `ReactFindings.spec.ts` moved to `MasterDetail.spec.ts` and `RowDrag.spec.ts`, where React has them since its #76. Three were missing: a keyboard drop's focus with a nested grid, nothing stored when nothing changed, and the group panel's announcement in the browser.
- **`core-drift.json` lists no moved files any more:** React has deleted the modules that are in `@gridwise/core`.
- **`pnpm check:twins` keeps it that way** (user, 2026-12-30): CI fails when a React test has no twin. It compares titles, not assertions, and counts a skipped test as missing.
