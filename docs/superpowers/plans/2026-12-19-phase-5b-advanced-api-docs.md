# Phase 5b: Advanced, API and Guide Docs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Port the rest of React's docs content pages (Advanced, API, guides), their examples, the generated props tables and the Playwright specs that visit them.

**Architecture:** Same card and marker pipeline as 5a. A Node script (`scripts/generate-api.mjs`, TypeScript compiler API) writes `projects/docs/src/generated/api.json` from the library's types, plus `DataGridInputs`/`DataGridOutputs` entries read from `DataGrid.ts` (`input()`/`output()` fields, described by the matching `DataGridProps` member). `<gw-props-table of only exclude>` markers render a `PropsTable` component.

**Tech Stack:** Angular 22, ngx-markdown, TypeScript compiler API (workspace `typescript` ~6.0), Playwright.

**Spec:** docs/superpowers/specs/2026-12-17-angular-port-design.md (Phase 5).

## Global Constraints
- React is read only at pin `ab7d19bcb3efa421c69c851327795efd0f2b1566`; never modified.
- Example selectors `gw-ex-<kebab>`; examples are standalone OnPush components with signal state.
- Navigation in e2e is relative to `/angular-gridwise/`.
- Docs initial bundle: size rule (overage rounded up + 1 kB) when the warning trips.
- Public API is unchanged in this phase (docs only).

## Review Focus
- A props table whose `of` names an unknown type shows "Unknown type", never an empty table.
- `api.json` must not drift from `types.ts`: a test regenerates it and compares.
- Outputs pages must name Angular outputs (`sortChange`), never React's `onSortChange`.
- Examples with editing must keep server rejections visible (the fake server rejects salary > band).
- Theme examples must not leak a theme to other cards on the page.

### Task 1: API generator, props tables, API pages
Files: `scripts/generate-api.mjs` (+ `scripts/generate-api.test.mjs`), `projects/docs/src/generated/api.json`, `projects/docs/src/app/markdown/props-table.ts` (+ spec), `split-examples.ts` (props-table chunks), pages `api/{column-def,config,events,props,ref,storage}.md`, examples ApiStorage, ControlledConfig.
- [ ] Test: `props-table.spec.ts` renders `of="SidebarOptions"` rows (name, type, description, default, required star), `only`/`exclude`, and "Unknown type" for a bad name. Fails first.
- [ ] Test: `generate-api.test.mjs` checks the committed `api.json` equals a fresh run (drift) and that `DataGridOutputs` has `sortChange`, no `onSortChange`.
- [ ] Implement; `pnpm api` script; `build` runs it before the docs build.
- [ ] Commit `feat(docs): generate the API tables and port the API pages`.

### Task 2: Advanced pages
cell-editing (CellEditing, SpreadsheetEditing, RowEditing, CustomEditor), fill-handle (FillHandle), master-detail (MasterDetail, MasterDetailSingle, MasterDetailForm), row-grouping (RowGroupingGrid, GroupPanelSizes, ServerGroupingGrid).
- [ ] Port examples and pages as in 5a; docs tests, build, examples-smoke pass. Commit `feat(docs): port the advanced pages`.

### Task 3: Guide pages
headless (Headless), hotkeys (Hotkeys), performance (PerfBench), recipes (UrlState), theming (Theming, CustomTheme), features/i18n-rtl (I18nRtl), contributing, changelog, versioning.
- [ ] Same steps. Commit `feat(docs): port the guide pages`.

### Task 4: Playwright twins
`editing`, `fill-handle` (twins; the 4d Angular-only test moves to `fill-handle-pointer.spec.ts`), `grouping`, `master-detail`; remove the 5b `fixme`s in `a11y` and `grid` (RTL).
- [ ] Port, run each with `--repeat-each=3`, then the full suite. Commit `test(e2e): port the advanced page specs`.

### Task 5: Ship
- [ ] FEATURE_PARITY, DECISIONS, definition of done, final review, PR into `feat/docs-examples`.
