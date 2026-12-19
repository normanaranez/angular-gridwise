# Phase 4e: Angular Query adapter and `ng add` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fill the `@gridwise/angular/angular-query` entry with `injectGridInfiniteQuery` (the port of React's `useGridInfiniteQuery`) and ship an `ng add @gridwise/angular` schematic that adds the stylesheet to an app.

**Architecture:** The adapter wraps `@tanstack/angular-query`'s `injectInfiniteQuery` with an options function (TanStack Angular's convention), keeps the grid's sort and filters in a signal, and returns a `dataSource` signal plus `gridHandlers` bound to the grid's `sortChange` / `filterChange` outputs. The schematic follows Angular's "Schematics for libraries" guide: TypeScript sources under `projects/datagrid/schematics/`, compiled to CommonJS into `dist/datagrid/schematics/` by `build:lib`, declared by the package's `schematics` field.

**Tech Stack:** Angular 22.3, `@tanstack/angular-query` 5.108, `@angular-devkit/schematics` / `@schematics/angular` 22.3, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md` (§5.1 mapping table row `./react-query`, §5.5 Package, §6 phase 4).

## Global Constraints

- Mapping (spec §5.1): "`./react-query` → `useGridInfiniteQuery` | `./angular-query` → `injectGridInfiniteQuery`; its `gridProps` become `gridHandlers` you bind to the outputs".
- Spec §5.5: "`ng add` schematic adds `@gridwise/angular/styles.css` to the app's `angular.json` styles."
- `@tanstack/angular-query` stays an optional peer (`>=5.0.0`); the main and headless bundles must not import it (`buildOutput.spec.ts`).
- React reference only at pin `ab7d19bcb3efa421c69c851327795efd0f2b1566`; `src/reactQuery.ts` and `tests/components/ReactQueryAdapter.test.tsx` leave the drift exemptions.
- Public API decisions are pre-approved (user, 2026-12-19); record each in `docs/DECISIONS.md`.

## Public API (decided)

```ts
// @gridwise/angular/angular-query
export interface InjectGridInfiniteQueryOptions<TData> {
  queryKey: QueryKey; fetchPage: FetchPage<TData>; pageSize?: number; staleTime?: number;
}
export interface GridInfiniteQuery<TData> {
  dataSource: Signal<ExternalDataSource<TData>>;
  gridHandlers: {
    sortChange: (sorting: SortItem[]) => void;
    filterChange: (event: { filters: FilterItem[]; globalFilter: string }) => void;
  };
  query: Signal<DataQuery>;
}
export function injectGridInfiniteQuery<TData>(
  options: () => InjectGridInfiniteQueryOptions<TData>,
  injector?: Injector,
): GridInfiniteQuery<TData>;
```

```html
<gw-data-grid [columns]="cols" [getRowId]="id" [dataSource]="people.dataSource()"
  (sortChange)="people.gridHandlers.sortChange($event)" (filterChange)="people.gridHandlers.filterChange($event)" />
```

`ng add @gridwise/angular [--project <app>]`: adds `@gridwise/angular/styles.css` to the build target's `styles` (and the `test` target's, when it has a `styles` array) once; `"ng-add": { "save": "dependencies" }`.

## Review Focus

1. Sort or filter changes while page 2 is loading: the new query starts at page 0 with the new sort, and the old pages never show.
2. `fetchNextPage` called repeatedly (the grid's scroll end fires several times) loads each page once.
3. A reactive `queryKey` (a signal read in the options function) refetches with the new key.
4. `ng add` run twice adds the stylesheet once; a library project or a missing project fails with a clear message.
5. Calling `injectGridInfiniteQuery` outside an injection context without an `injector` throws Angular's NG0203, not an obscure error.

---

### Task 1: `injectGridInfiniteQuery`

**Files:**
- Create: `projects/datagrid/angular-query/injectGridInfiniteQuery.ts`
- Modify: `projects/datagrid/angular-query/public-api.ts`
- Test: `projects/datagrid/tests/components/ReactQueryAdapter.spec.ts` (twin), `projects/datagrid/tests/components/AngularQueryAdapter.spec.ts` (Angular-only), `tests/unit/publicTypes.spec.ts` (restore React's `UseGridInfiniteQueryOptions` line as `InjectGridInfiniteQueryOptions`)

**Interfaces:** Produces the public API above. Consumes `ExternalDataSource`, `FetchPage`, `SortItem`, `FilterItem`, `DataQuery` types and `stableStringify` from `src/lib`.

- [ ] **Step 1: Write the twin** 'passes each page its pageIndex, also when React Query refetches every page': same assertions (`[0, 1]` then `[0, 1, 0, 1]` after `retry()`), the hook run through `renderHook` inside a TestBed with `provideTanStackQuery(() => client)`; `result.current.dataSource()` replaces `.dataSource`.
- [ ] **Step 2: Write the Angular-only tests**: (a) 'a sort change refetches from page 1 with the new sort, dropping the old pages' (load 2 pages, call `gridHandlers.sortChange([{id:'name',desc:true}])`, expect next call `pageIndex 0` with that sorting and rows of length 1); (b) 'fetchNextPage while a page is loading fetches it once'; (c) 'a signal read in the options re-keys the query'; (d) 'drives a rendered grid: sorting a header refetches page 0 sorted' through `<gw-data-grid>` with `[dataSource]` and the two handlers bound; (e) 'outside an injection context it throws NG0203'.
- [ ] **Step 3: Run them**: `pnpm ng test datagrid --watch=false --include tests/components/ReactQueryAdapter.spec.ts --include tests/components/AngularQueryAdapter.spec.ts` → FAIL (module missing).
- [ ] **Step 4: Implement** per React's `reactQuery.ts`: `assertInInjectionContext` unless `injector` given; `query = signal<DataQuery>(…)`; a plain `Map` for cursor → page index; `injectInfiniteQuery(() => ({ queryKey: [...o.queryKey, query()], queryFn, initialPageParam: undefined, getNextPageParam, ...staleTime }), { injector })`; `dataSource = computed(...)` from the result signals; handlers set `query`.
- [ ] **Step 5: Run the tests** → PASS; re-run 3×.
- [ ] **Step 6: Commit** `feat(angular-query): add injectGridInfiniteQuery`.

### Task 2: `ng add` schematic

**Files:**
- Create: `projects/datagrid/schematics/collection.json`, `schematics/ng-add/{index.ts,schema.json,schema.ts}`, `projects/datagrid/tsconfig.schematics.json`, `vitest.schematics.config.ts`, `projects/datagrid/schematics/ng-add/index.test.ts`
- Modify: `projects/datagrid/package.json` (`schematics`, `ng-add`), root `package.json` (`build:lib` compiles and copies; `test:schematics` in `pnpm test`; devDependencies `@angular-devkit/schematics`, `@schematics/angular` `~22.3.2`), `scripts/check-pack.mjs` (tarball has `schematics/collection.json` and the factory loads), `tests/unit/packageManifest.spec.ts`, `tests/unit/buildOutput.spec.ts`, `eslint.config.js`/lint patterns if needed.

- [ ] **Step 1: Write the tests** (SchematicTestRunner against `dist/datagrid/schematics/collection.json`, workspace + application from `@schematics/angular`): 'adds the stylesheet to the app build styles', 'adds it to the test target styles too', 'running it twice adds it once', 'picks the named --project', 'fails clearly for a library project', 'fails clearly for an unknown project'.
- [ ] **Step 2: Run** `pnpm build:lib && pnpm test:schematics` → FAIL (no collection).
- [ ] **Step 3: Implement** with `updateWorkspace` from `@schematics/angular/utility`; default project = the only application (or `defaultProject`-free: the first application); `SchematicsException` messages `Project "x" not found.` / `Project "x" is a library; ng add sets up applications.`.
- [ ] **Step 4: Run** → PASS; `pnpm check:pack` → resolves entries and loads the ng-add factory.
- [ ] **Step 5: Commit** `feat: add the ng add schematic`.

### Task 3: Ship

- [ ] FEATURE_PARITY (exports, twin row, entry status), DECISIONS (adapter shape, schematic build, devkit deps), drift exemptions removed for the two React files (`reactQuery.ts` exempt as "ported to the Angular Query API", the test patched), `.size-limit.json` entry for `angular-query`, README + getting-started install text (`ng add @gridwise/angular`), changeset (minor), definition of done incl. e2e. Commit `feat: ship the angular-query adapter and ng add`.
