# Phase 4c: Pager, pinned rows, tree and grouping rows, group panel, master-detail and row drag Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `<gw-data-grid>` gets React's pager, pinned top and bottom rows, group panel (header drop target and sortable chips), master-detail panels and row drag. The tree and grouping rows that 4a renders are proven against their React twins. The 7 React twins listed for 4c pass: RowGrouping, ServerGrouping, TreeData, MasterDetail, PinnedRows, Pagination and RowDrag (151 tests).

**Architecture:** Same as 4a/4b. There is one standalone OnPush component per React component, at React's path (`.tsx` → `.ts`, drift `exempt` "rewritten for Angular"). Each reads `GRID_UI`. Markup, ARIA and Tailwind classes match React's 1:1. The logic is already ported (`dropSlots`, `groupInsertIndex`, `useStickyStacks`, `treeData`, `useRowGrouping`, `useServerGroups`), so this phase is UI. React's `useRowDrag` (its own mouse and keyboard handling, not dnd-kit) becomes `injectRowDrag` on signals in the same file. The group panel's dnd-kit becomes CDK drag-drop, plus a keyboard bridge shaped like 4b's `ColumnDndContext`.

**Tech Stack:** Angular 22 signals, `@tanstack/angular-table` (`flexRenderComponent` for the expand and drag columns; a second core-only table for pinned rows, as React's `useTable`), `@tanstack/angular-virtual`, `@angular/cdk/drag-drop`, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md`. It argues from §5.3 (`renderDetail(row)` → `<ng-template gwDetail let-row>` or a `TemplateRef` input) and §5.4. The 4a plan's "Phase 4 split" table fixes this sub-phase's scope and twins.

## Global Constraints

- Everything in the 4a and 4b plans' Global Constraints still holds:
  - selector prefix `gw`, OnPush and signals, markup matching React's 1:1;
  - the size budget rule;
  - CLAUDE.md rules 1, 6, 9 and 10;
  - `isPlatformBrowser` guards on effects that do I/O or call app code;
  - portals for floating UI.
- The inputs and outputs already exist from 4a: `pagination`, `pageSizeOptions`, `pinnedTopRows`, `pinnedBottomRows`, `rowDrag`, `rowDrop`, `canDropRow`, `renderDetail`, `hasDetail`, `detailHeight`, `detailExpandMode`, `detailExpandedChange`, `showGroupPanel`, `groupPanelSize`, `groupPanelHeight`, `treeData`. No type in `types.ts` changes.
- The one new public export is the `DataGridDetail` directive: `<ng-template gwDetail let-row>`, context `{ $implicit: GridRow<TData> }`. The spec names it. **Confirm its signature with the user before Task 5**, as with `gwToolbar`. The `renderDetail` input wins over content.
- System columns are built as React's `systemColumns` builds them, in React's order:
  - drag column (`rowDrag`);
  - selection column;
  - expand column (`renderDetail && !treeData`).
  Their cells are components through `flexRenderComponent`, as `SelectionColumn.ts` does.
- Group panel drag in CDK:
  - the panel is a header drop target. It is a `cdkDropList` with sorting disabled, connected from the header lists only while the panel shows, with the header axis `'free'`;
  - the chips sit in their own nested `cdkDropList` with `cdkDropListOrientation="mixed"`, connected to nothing;
  - a header drop goes through `onHeaderDrop(activeId, GROUP_PANEL_ID, dropRect)`, React's code, with `groupInsertIndex` fed by CDK's `dropPoint`;
  - a chip let go with its pointer outside the panel's rect is ungrouped;
  - announcements are the locale's `groupChip*` strings, in the panel's own live region in the portal.
- Row drag thresholds and timings are React's: `DRAG_THRESHOLD = 4` px, edge autoscroll `EDGE = 40` px at 12 px a frame, and preview `OFFSET = 12` px.
- MasterDetail twins that need 4d's row editing are written as `it.todo` with a `// 4d` comment:
  - `"moving focus from a row edit into that row…"`;
  - `'row editing in a grid nested in a panel keeps the row open when moving between its editors'`.
- ApiRenames' `it.todo` `'detailExpandMode and onDetailExpandedChange work like expandMode and onDetailToggle'` becomes a real twin in Task 5.

## Review Focus

1. **A grid nested in a detail panel.** Keys, Escape, row drags and group-panel drops inside the inner grid never act on the outer grid, and the reverse. Pinned in Task 5 (the MasterDetail twins `'arrow keys in a nested grid move only the nested grid'`, plus `'Escape in a panel of a nested grid returns focus to the nested row and leaves the outer panel open'`) and Task 4 (`'a header dropped on one grid's group panel never groups another grid'`).
2. **Destroy mid-drag.** Destroying the grid during a pointer or keyboard row drag removes every `window`/`document` listener and the animation frame, and restores `document.body.style.cursor`. Pinned in Task 6 (`'destroying the grid mid row drag removes its listeners and restores the cursor'`).
3. **The lifted row leaves the data.** A data change that removes the dragged row or its target ends the drag without calling `rowDrop`, and no error is thrown. Pinned in Task 6 (`'a lifted row that leaves the data ends the drag without a drop'`).
4. **Empty and unknown-size pages.** With zero rows the pager shows React's `0–0` range and disables every page button. With a server page count that is unknown, Last is hidden and Next follows `nextCursor`. Pinned in Task 1 (`'an empty grid shows an empty range and disables the page buttons'`; the unknown count is a twin).
5. **Server rendering.** A grid with the pager, pinned rows, the group panel with chips and an initially expanded detail renders on the server without touching `document`/`window`. Pinned in Task 7's SSR case.

---

### Task 1: Pager

**Files:**
- Create: `features/pagination/Pager.ts`, `[gw-pager]` on a `<nav>`: React's markup, `DEFAULT_SIZES = [10, 25, 50, 100]`, the loading range and the RTL chevrons. It renders nothing without `grid.pagination`.
- Modify: `DataGrid.ts` renders `<nav gw-pager>` between the scroll area's row and the status footer, where React's `<Pager />` sits.
- Twin (`patch`): `tests/components/Pagination.spec.ts` (25).
- Test (Angular-only, in the same file under `describe('pagination: Angular')`): `'an empty grid shows an empty range and disables the page buttons'` (Review Focus 4).

**Interfaces:**
- Consumes: `grid.pagination` (`pageIndex`, `pageSize`, `pageCount`, `rowCount`, `canPreviousPage`, `canNextPage`, `setPagination(partial)`).
- Produces: nothing new for later tasks.

- [ ] **Step 1:** Write the twins and the Angular-only test.
- [ ] **Step 2:** Run `pnpm ng test datagrid --watch=false --include tests/components/Pagination.spec.ts`. Expected: the pager-bar twins FAIL (no pager). The headless twins may already pass; record which ones in the ledger.
- [ ] **Step 3:** Implement `Pager` and place it.
- [ ] **Step 4:** PASS, three runs; the full library suite is green.
- [ ] **Step 5: Commit** `feat(ui): add the pager`

### Task 2: Pinned rows

**Files:**
- Create: `features/pinnedRows/PinnedRows.ts`, `[gw-pinned-rows]` with inputs `side: 'top' | 'bottom'` and `rowIndexStart: number`. It owns a core-only table (`injectTable` with `tableFeatures({})`, `getRowId: (_, i) => String(i)`) over `ui.props.columns()` and the side's rows. Rows carry `data-pinned`, no `data-row-id`. A cell uses the column's `cell` renderer through `flexRender` when one is defined, else `formatValue`.
- Modify: `DataGrid.ts`, using React's sticky wrappers:
  - with top pinned rows, `<div data-dg-sticky="top" class="sticky top-0 z-30">` holds the header plus the top pinned rows;
  - with bottom pinned rows, `<div data-dg-sticky="bottom" class="sticky bottom-0 z-20">` holds the bottom pinned rows plus the footer totals.
  `injectStickyStacks` already reads them.
- Twin (`patch`): `tests/components/PinnedRows.spec.ts` (7).

- [ ] **Step 1:** Write the twins. **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS, three runs; full suite green.
- [ ] **Step 5: Commit** `feat(ui): add pinned top and bottom rows`

### Task 3: Tree, grouping and server-grouping twins

The rows, the tree cell and server groups already render (4a). This task proves them against React and fixes what the twins find. Every fix needs a twin that failed first.

**Files:**
- Twins (`patch`):
  - `tests/components/TreeData.spec.ts` (9);
  - `tests/components/ServerGrouping.spec.ts` (36);
  - `tests/components/RowGrouping.spec.ts`, every block except `group panel size and height` and `group panel chips` (Task 4 adds those).
- Modify: only what failing twins point at.

- [ ] **Step 1:** Write the twins. **Step 2:** Run them; list each failure and its cause in the ledger.
- [ ] **Step 3:** Fix each failure, one at a time.
- [ ] **Step 4:** PASS, three runs; full suite green.
- [ ] **Step 5: Commit** `test(ui): prove tree and grouping rows against React's twins` (or `fix(ui): …` when fixes landed)

### Task 4: Group panel

**Files:**
- Create: `features/grouping/GroupPanel.ts`:
  - `[gw-group-panel]` exporting `GROUP_PANEL_ID = '__group_panel__'`, React's `SIZES` and `CHIP`;
  - the region is the header drop target described in Global Constraints, and chips are `cdkDrag` with the label `<span>` as `cdkDragHandle`, `role="button"`, `aria-roledescription` = `t.groupChipRoleDescription`, and `tabindex="0"`;
  - the chip preview is `*cdkDragPreview` with React's outside styling, from a `outside = signal(false)` updated on `cdkDragMoved`;
  - the Expand all / Collapse all buttons;
  - the keyboard bridge is on the chip label: Space picks up, ←/→ move, Space or Enter drops, Escape or focus loss cancels, with the `groupChip*` announcements and `aria-describedby` → `t.groupChipInstructions`. It is RTL-aware.
- Modify:
  - `features/dnd/HeaderDndContext.ts`: `drop()` passes a header dropped on the panel to `onMove(activeId, GROUP_PANEL_ID, { left: x, top: y, width: 0, height: 0 })` from `e.dropPoint`;
  - `HeaderGroupRow.ts`: `[cdkDropListConnectedTo]` is the panel list while it shows;
  - `DataGrid.ts`:
    - renders `<div gw-group-panel>` inside the `gwColumnDnd` container when `showGroupPanel() && grid.groupingEnabled`, and moves that container up to wrap the panel and the scroll row, as React's `ColumnDndContext` does;
    - sets `gwColumnDndAxis` to `'free'` then;
    - ports React's `onHeaderDrop`.
- Twins (`patch`): `RowGrouping.spec.ts`'s `group panel size and height` and `group panel chips` blocks.
- Test (Angular-only): `tests/components/GroupPanel.spec.ts`:
  - `'Space, ArrowRight, Space moves a chip and announces it'`;
  - `'Escape cancels a chip drag'`;
  - `'a header dropped on one grid's group panel never groups another grid'` (Review Focus 1; it drives `onHeaderDrop` through the CDK drop event of the second grid's panel).
- e2e: `e2e/group-panel.spec.ts` on the test page `__spike/grid` with `showGroupPanel` on (add a toggle via query `?groupPanel=1`). Its tests:
  - a header dropped on the panel groups at the drop position;
  - a chip dragged past another reorders;
  - a chip dropped outside the panel ungroups;
  - a 5 px move starts nothing.
  It replaces `e2e/spike-cdk-drag.spec.ts`'s group-panel test and `spike-drag.ts` (remove both and the route).

**Interfaces:**
- Produces: `GROUP_PANEL_ID` from `features/grouping/GroupPanel.ts`, and `ColumnDndContext.onMove`'s third argument is now filled for panel drops.

- [ ] **Step 1:** Write the twins, `GroupPanel.spec.ts` and the e2e spec. **Step 2:** FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** PASS, three runs. `pnpm test:e2e:docker e2e/group-panel.spec.ts e2e/header-drag.spec.ts --repeat-each=5` is green.
- [ ] **Step 5: Commit** `feat(ui): add the group panel`

### Task 5: Master-detail

**Files:**
- Create: `features/detail/useMasterDetail.ts`. It holds React's `setDetail`, `setAllDetails`, `detailModeOf`, `detailToggleOf` and `DetailTable` (`patch`), plus `createExpandColumn()` with `ExpandToggle` (`gw-expand-toggle`) and `DetailHeader` components.
- Create: `features/detail/DetailRow.ts`, `[gw-detail-row]` with inputs `row`, `index`. It has React's gridcell/region markup and its Escape rules (the portaled-popup and open-combobox exceptions). It stops click, mousedown and dblclick. It renders the detail template with `{ $implicit: row }` and shows `locale.renderError` when the template throws, as `Cell.ts` does.
- Create: `components/templates.ts` `DataGridDetail` (`ng-template[gwDetail]`) with a typed context guard; export it from `index.ts`; add it to `publicSurface.spec.ts`. **Needs the user's yes first.**
- Modify:
  - `DataGrid.ts`:
    - adds the expand column to `systemColumns`;
    - `detailTemplate = computed(renderDetail() ?? detailContent()?.template)` feeds `renderDetail` in the grid options;
    - the toggle hotkey branch;
    - `expandAll` / `collapseAll` / `setDetailExpanded` as React's ref API;
  - `components/Body/VirtualBody.ts` / `Row.ts`: the detail row under an expanded row, measured by the virtualizer.
- Twins (`patch`): `tests/components/MasterDetail.spec.ts` (26; two `it.todo` for 4d) and the ApiRenames detail twin.

- [ ] **Step 1:** Write the twins and Review Focus 1's `'Escape in a panel of a nested grid returns focus to the nested row and leaves the outer panel open'`. **Step 2:** FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** PASS, three runs; full suite green.
- [ ] **Step 5: Commit** `feat(ui): add master-detail panels`

### Task 6: Row drag

**Files:**
- Create: `features/rowDrag/useRowDrag.ts` (drift `exempt` "rewritten for Angular"). It holds `injectRowDrag<TData>(args: () => UseRowDragArgs<TData>): RowDragUi<TData>`, with React's types (`RowDragState`, `RowDragUi`, `UseRowDragArgs`, whose `scrollRef` becomes `scrollEl: Signal<HTMLDivElement | undefined>`). `state` is a signal, and `RowDragUi` exposes `state: Signal<RowDragState | null>` and `previewText: Signal<string | null>`.
  - Window listeners (keydown, pointerdown and focusin, all capture) live while `state() !== null`.
  - The autoscroll frame and the body cursor live while a pointer drag runs.
  - Everything is removed on drag end and on destroy (Review Focus 2).
  - When the dragged row or its target is no longer in `rows`, the drag ends with no drop (Review Focus 3).
- Create:
  - `features/rowDrag/DragColumn.ts` (`createDragColumn()`, `DragHandle`, `DragHeader`);
  - `features/rowDrag/RowDragPreview.ts`, rendered into the portal, as Popover's host is moved.
- Modify:
  - `GridContext.ts` adds `rowDrag: RowDragUi<TData>` (replacing 4a's `unknown`);
  - `DataGrid.ts` wires React's `useRowDrag` call (disabled while sorted or grouped; `isDroppable`, `labelOf`, `refocus` with `CSS.escape`), the drag column and `<div gw-row-drag-preview>`;
  - `Row.ts` adds `data-dragging` / `data-drop`.
- Twin (`patch`): `tests/components/RowDrag.spec.ts` (22).
- Test (Angular-only): `tests/components/RowDragLifecycle.spec.ts` with Review Focus 2 and 3.
- e2e: `e2e/row-drag-pointer.spec.ts` on a new `__spike/rows` page (a flat grid with `rowDrag`, plus a tree variant via `?tree=1`). Its tests:
  - drop after the lower half of a row;
  - drop inside a tree row;
  - autoscroll near the bottom edge;
  - Escape during a pointer drag.
  Run it with `--repeat-each=5`.

- [ ] **Step 1:** Write the twins, the lifecycle spec and the e2e spec. **Step 2:** FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** PASS, three runs; the e2e spec is green 5×.
- [ ] **Step 5: Commit** `feat(ui): add row drag`

### Task 7: SSR, docs and the definition of done

**Files:**
- Modify: `tests/ssr/ssr.test.ts` adds `'renders the pager, pinned rows, the group panel and an open detail on the server'` (Review Focus 5).
- Modify:
  - `docs/FEATURE_PARITY.md` (the 4c components, twins, props, ref rows and Angular-only specs);
  - `docs/DECISIONS.md` (a "Rows (Phase 4c)" section: the panel's CDK lists and keyboard bridge, `injectRowDrag`, the pinned-rows table, `gwDetail`);
  - the drift manifest (new components `exempt` with a reason; `useMasterDetail.ts` `patch`; the twins `patch`).
- Changeset: `minor`, "pager, pinned rows, group panel, master-detail and row drag".

- [ ] **Step 1:** Write the SSR case; run `pnpm build:lib && pnpm test:ssr`. Expected: FAIL only where a component touches the DOM on the server; guard it.
- [ ] **Step 2:** Update the docs, the manifest and the changeset.
- [ ] **Step 3:** Run the definition of done (`pnpm lint && pnpm typecheck && pnpm build && pnpm test && pnpm size && pnpm check:drift`), plus `pnpm check:pack`, `pnpm test:scripts` and the whole `pnpm test:e2e:docker`. Expected: all green; size limits follow the rule.
- [ ] **Step 4: Commit** `feat: ship the row features`. Then:
  1. run the final whole-branch review and apply the fix pass;
  2. push `feat/ui-rows`;
  3. open the PR against `feat/ui-chrome`.
