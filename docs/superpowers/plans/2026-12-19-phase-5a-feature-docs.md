# Phase 5a: Feature pages and examples Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port React's live example card, the shared example helpers, the 25 pages of the docs' Features section (without the four Advanced pages) with their 34 examples, BasicGrid on Getting Started, and the Playwright specs that visit those pages.

**Architecture:** `<gw-example name>` grows into React's `LiveExample` card: a titled `<section>` with Preview / Code tabs, the preview inside an `ExampleFrame` (the docs' grid theme, colour mode and direction), the code tab showing the example's own source (imported as text) highlighted by Prism with a copy button. Examples are standalone components in `projects/docs/src/app/examples/<kebab>.ts`, registered by React's PascalCase name. Pages are Markdown in `projects/docs/src/pages/features/*.md`, routed once listed in `PAGES`.

**Tech Stack:** Angular 22.3, ngx-markdown + Prism, `@gridwise/angular` from source, Playwright in Docker.

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md` §5.6 (Docs), §6 phase 5.

## Global Constraints

- Spec §5.6: "same pages, navigation, landing, playground and 61 live examples as React's docs … live examples placed by a `<gw-example name="…">` marker … Same look (fonts, brand, colours)."
- React reference only at pin `ab7d19bcb3efa421c69c851327795efd0f2b1566` (`apps/docs/src/...`, `e2e/...`); never modify react-gridwise.
- Examples show the Angular way to do what React's example does: same data, columns, inputs and initial config, same visible result and title; React-only idioms (hooks, refs, JSX) become Angular ones (signals, `viewChild(DataGrid)`, templates).
- Page text is React's, with React API names replaced by the Angular names in `docs/FEATURE_PARITY.md` (props → inputs, `onX` → outputs `(x)`, `ref.current.m()` → `grid.m()`, `useGridInfiniteQuery` → `injectGridInfiniteQuery`).
- Every Playwright twin keeps React's test names and assertions; navigation uses relative paths (`'features/sorting'`).
- Docs initial-bundle warning may rise per the size rule (overage rounded up + 1 kB), recorded in DECISIONS.

## Review Focus

1. The Code tab shows the example's real source, for every registered example (no blank or placeholder tabs).
2. Theme, colour mode and RTL from the docs settings reach every example grid.
3. A page with two examples (Filtering + ServerFilters…) keeps each example's state separate, and navigating between pages destroys the old grids (no leaked listeners or timers from mock servers).
4. Examples with mock servers (`mockApi.ts`) still load after a page revisit and don't keep fetching after leaving.
5. Every nav entry in the Features section that has a page renders it; slugs with no page stay hidden.

---

### Task 1: Example card and shared helpers

**Files:**
- Modify: `projects/docs/src/app/examples/example.ts` (card), `examples/registry.ts` (`{ load, source }` entries), `projects/docs/src/app/settings/docs-settings.ts` (expose `gridTheme`, `dir` if missing), `projects/docs/src/styles.css` (`.gw-callout`)
- Create: `examples/example-frame.ts`, `examples/code-block.ts`, `examples/mock-api.ts`, `examples/columns.ts`, `examples/toolbar.ts` (ports of `mockApi.ts`, `columns.ts`, `toolbar.ts`), `examples/basic-grid.ts`
- Remove: `examples/hello.ts`
- Test: `projects/docs/src/app/examples/example.spec.ts`

- [ ] **Step 1: Write the failing tests**: 'renders the example in a titled section with its file name'; 'the Code tab shows the example source and Copy copies it'; 'an unknown name says so'; 'the preview takes the docs theme and direction' (settings `dir = 'rtl'` → wrapper `dir="rtl"`).
- [ ] **Step 2: Run** `pnpm ng test docs --watch=false` → FAIL.
- [ ] **Step 3: Implement.** Registry entry: `{ load: () => import('./multi-sort').then((m) => m.MultiSort), source: () => import('./multi-sort.ts?raw' or with { loader: 'text' }) }`; pick whichever the Angular application builder supports (verify with `pnpm build`), record it in DECISIONS. Card markup mirrors React's `LiveExample` (tablist `aria-label="Example view"`, tabs `role="tab"` with `aria-selected`).
- [ ] **Step 4: Run** docs tests and `pnpm build` → PASS; getting-started shows BasicGrid.
- [ ] **Step 5: Commit** `feat(docs): add the live example card and shared example helpers`.

### Task 2: Features batch A (16 examples, 11 pages)

Pages and examples: sorting (MultiSort), filtering (Filtering, ServerFilters), row-selection (RowSelection, SelectAcrossPages), virtualization (Virtualization), infinite-scroll (InfiniteScroll, InfiniteReactQuery), pagination (Pagination, ServerPagination), tree-data (TreeData, TreeDataOrgChart), grouped-columns (GroupedColumns), cell-range (CellRange), export (Export, ExportAll).

- [ ] Port each example and page; register them in `registry.ts` and `PAGES`.
- [ ] `projects/docs/src/app/pages.spec.ts` (new): 'every registered example loads and has a source' (iterate `EXAMPLES`), 'every marker in a page names a registered example' (iterate `PAGES`).
- [ ] Run `pnpm ng test docs --watch=false`, `pnpm build`, open each page in `pnpm dev` and check it renders → PASS.
- [ ] Commit `feat(docs): port the sorting to export feature pages`.

### Task 3: Features batch B (18 examples, 14 pages)

Pages and examples: header-menu (HeaderMenu, CellMenu), drag-and-drop (DragAndDrop), resizing (Resizing, FitColumns), pinning (Pinning), pinned-rows (PinnedRows), row-drag (RowDrag, TreeRowDrag), alignment (Alignment), column-colors (ColumnColors), sidebar (Sidebar), toolbar (ToolbarControls), external-controls (ExternalControls), persistence (Persistence), saved-views (SavedViews), error-handling (ErrorHandling, EmptyLoading).

- [ ] Same steps as Task 2. Commit `feat(docs): port the header menu to error handling feature pages`.

### Task 4: Playwright twins for the feature pages

Specs: `grid`, `column-colors`, `external-controls`, `fit-columns`, `pagination`, `pinned-rows`, `sidebar-strip`, `cell-menu`, `tree`, `views`, `row-drag`.

- [ ] Port each spec from `<pin>:e2e/<name>.spec.ts` with React's test names and assertions (relative `goto`). A test that can't hold is a finding recorded in FEATURE_PARITY, not a skip.
- [ ] Run `pnpm build && pnpm test:e2e:docker` (whole suite) and each new spec with `--repeat-each=3` → PASS.
- [ ] Commit `test(e2e): port the feature page specs`.

### Task 5: Ship

- [ ] FEATURE_PARITY rows (examples, pages, Playwright specs), DECISIONS (card, source import, mock API, docs budget), definition of done. Commit `docs: record phase 5a`.
