# Phase 4d: Editing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port React's editing UI: the cell editor (built-in and custom), row editing, undo of edits, paste and clear, the fill handle and the cell context menu. Also fix the four React findings that 4c flagged; the user pre-approved these fixes on 2026-12-19.

**Architecture:** The headless editing core is already ported: `features/editing/useCellEditing.ts` (`injectCellEditing`, `EditingInternal`), `editHistory`, `overlay`, `parse`, `pastePlan`, `fill/planFill`, `range/clipboard`. This phase adds the components and wiring that React keeps in `CellEditor.tsx`, `Cell.tsx`, `Row.tsx`, `useFillHandle.ts`, `CellMenu.tsx` and `DataGrid.tsx`. Each is ported as an Angular component or `inject*` function in the file named after React's, as in 4a–4c.

**Tech Stack:** Angular 22 (zoneless, signals, OnPush), `@tanstack/angular-table`, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md` (§5.3: `meta.editor` is an Angular component whose signal inputs are `CellEditorProps`' fields, created with `NgComponentOutlet` inputs; §6 phase 4d).

## Global Constraints

- **React source:** read it only at pin `ab7d19bcb3efa421c69c851327795efd0f2b1566` (`git -C ../react-gridwise show <pin>:packages/datagrid/<path>`).
- **Twins:** every React test in `CellEditing`, `RowEditing`, `EditUndo`, `EditingDataModes`, `EditingReviewFixes`, `FillHandle`, `PasteClear` and `CellMenu` gets an Angular twin with the same name and assertions. Lines that differ are marked `// Angular`, and the twin awaits `fixture.whenStable()` after each event.
- **Text:** keep rendered text tight (`>{{ x }}<`), following the CLAUDE.md whitespace lesson.
- **Server rendering:** effects that start I/O or touch `window`/`document` are browser-only, and destroy hooks never call `cancelAnimationFrame` unless a frame is pending.
- **Drift:** new components are `exempt` with a reason; twins are `patch`.
- **Size:** raise a limit by the overage rounded up plus 1 kB.
- **Pre-approval:** the user pre-approved every recommendation on 2026-12-19 (memory `recommendations-pre-approved`). Rulings go to the ledger and DECISIONS; no stop for approval.

## Review Focus

1. **An open editor whose row leaves the screen or the data.** Scrolling the edited row out of the virtual window keeps the draft. A data refresh that removes the row closes the editor and throws nothing. Pinned in Task 1 (Angular-only `'an editor whose row leaves the data closes without an error'`).
2. **Async saves and destroy.** A save that settles after the grid is destroyed, or after the editor moved on, writes no DOM and calls no outputs. Pinned in Task 3 (Angular-only `'a save that settles after the grid is destroyed is ignored'`).
3. **A grid nested in a detail panel.** Typing, pasting, Delete and the fill handle inside the inner grid never edit the outer grid, and the reverse. Pinned in Task 4 (Angular-only `'paste into a nested grid edits only the nested grid'`).
4. **Destroy or Escape during a fill drag.** Document listeners are removed and nothing is written. Pinned in Task 5 (Angular-only `'destroying the grid mid fill drag removes its listeners'`).
5. **Custom editors and server rendering.** A custom `meta.editor` component gets `value`, `row`, `columnId`, `onChange`, `onCommit`, `onCancel`, `ariaLabel` and `initialText` as signal inputs; `editMode="row"` renders on the server. Pinned in Task 1 (a `CellEditing` twin with a custom editor) and Task 8 (SSR case).

---

### Task 1: Cell editor

**Files:**
- Create: `features/editing/CellEditor.ts`, `[gw-cell-editor]`.
  - Inputs: `row`, `columnId`, `meta`, `editor`, `active`.
  - React's markup: a `dg-editor-wrap` div; a text, date or number input, or a select of `editorOptions`; for a custom editor, `NgComponentOutlet` with inputs `{ value, row, columnId, onChange, onCommit, onCancel, error?, options?, ariaLabel, initialText? }`.
  - Behaviour: focus and select when it becomes active; React's keydown rules (Escape, Enter/Shift+Enter, Tab/Shift+Tab); React's blur rules (stay inside the cell; in row mode, stay inside the row but not its detail panel); the error message `dg-edit-msg` with `aria-describedby`.
  - Angular: write `el.value` when the draft resets (the `[value]` lesson).
- Modify `components/Body/Cell.ts`, using React's props as inputs: `editable`, `editing`, `editorActive`, `editStatus`, `editError`, `fillCorner`, `fillPreview`.
  - Show the editor; show the checkbox editor cell (`toggle` on change, stop mousedown); double-click starts editing (or toggles a checkbox column that has its own renderer).
  - Attributes: `data-editing`, `data-edit-status`, `data-edit-error`, `data-fill`, `aria-busy`, `aria-invalid`.
  - Show the error badge; take no mousedown while editing; render the fill handle span (Task 5 wires it).
- Modify `components/Body/Row.ts`: pass the editing state to each cell, as React's `RegionCells` does. Add `aria-busy` (`isRowSaving`) and z-index 30 on the edited row.
- Modify `DataGrid.ts`, porting from React:
  - `nextEditable`;
  - the move handler effect (`editing.setMoveHandler`, next to the announcer effect from 4c);
  - `moveRowEditor` in the ui context, replacing the stub;
  - the capture-phase type-to-edit keydown on the scroll element (browser only, with `isGridTarget` and `INTERACTIVE` copied from React).
- Twin (`patch`): `tests/components/CellEditing.spec.ts` (25).
- Angular-only test: `'an editor whose row leaves the data closes without an error'` (Review Focus 1), in `tests/components/EditingLifecycle.spec.ts`.

- [ ] **Step 1:** Write the twins and the lifecycle test. **Step 2:** FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** PASS, three runs; full suite green.
- [ ] **Step 5: Commit** `feat(ui): add the cell editor`

### Task 2: Row editing

**Files:**
- Modify `CellEditor.ts` / `DataGrid.ts` for whatever row mode needs beyond Task 1: Tab moves between the row's editors without saving (`moveRowEditor`), the row commits on blur out of the row, and a select doesn't commit in row mode.
- Twin (`patch`): `tests/components/RowEditing.spec.ts` (11).
- Un-todo MasterDetail's two row-editing tests:
  - `"moving focus from a row edit into that row's panel saves the row edit"`;
  - `'row editing in a grid nested in a panel keeps the row open when moving between its editors'`.

- [ ] **Steps:** twins FAIL → implement → PASS ×3, full suite → **Commit** `feat(ui): add row editing`

### Task 3: Undo, data modes and the review-fix twins

**Files:**
- Twins (`patch`): `EditUndo.spec.ts` (11), `EditingDataModes.spec.ts` (6), `EditingReviewFixes.spec.ts` (9). Un-skip ServerGrouping's `'undo of an edit inside a group that has since been collapsed…'`.
- Fix whatever they find, in the component that React's code would change.
- Angular-only test (Review Focus 2): `'a save that settles after the grid is destroyed is ignored'`, in `EditingLifecycle.spec.ts`.

- [ ] **Steps:** twins FAIL (or a ruling if they pass on arrival, with the reason) → fix → PASS ×3 → **Commit** `test(ui): port the editing undo, data-mode and review twins`

### Task 4: Paste and clear

**Files:**
- Modify `DataGrid.ts`: React's paste listener on the scroll element (browser only, `isGridTarget`, skipped while an editor is open, `hotkeys.bindings.paste` null turns it off) and React's `warnOnce` for a paste binding other than `Mod+V`. `clearCells` is already wired.
- Twin (`patch`): `PasteClear.spec.ts` (8).
- Angular-only test (Review Focus 3): `'paste into a nested grid edits only the nested grid'`, in `EditingLifecycle.spec.ts`.

- [ ] **Steps:** FAIL → implement → PASS ×3 → **Commit** `feat(ui): paste into the grid`

### Task 5: Fill handle

**Files:**
- Create: `features/fill/useFillHandle.ts` with `injectFillHandle(table, editing, enabled: () => boolean): FillUi`, using React's `FillUi` with signals: `corner: Signal<…>`, `dragging: Signal<boolean>`, plus `isPreview`, `start` and `over`. The document `mouseup` and the capture-phase `keydown` (Escape) are attached while a drag runs and removed on drag end and on destroy.
- Modify:
  - `GridContext.ts`: add `fill: FillUi`;
  - `Cell.ts`: the corner span and `mouseenter` → `fill.over`;
  - `Row.ts`: `fillCorner` / `fillPreview`;
  - `DataGrid.ts`: the `fillDown` hotkey action (React's `fillDown` with `selectCellRange`).
- Twin (`patch`): `FillHandle.spec.ts` (18).
- Angular-only test (Review Focus 4): `'destroying the grid mid fill drag removes its listeners'`, in `EditingLifecycle.spec.ts`.
- e2e: `e2e/fill-handle.spec.ts` on `__spike/rows?edit=1`: drag the handle down three rows and check the filled values.

- [ ] **Steps:** FAIL → implement → PASS ×3, e2e ×5 → **Commit** `feat(ui): add the fill handle`

### Task 6: Cell menu

**Files:**
- Create: `features/menu/CellMenu.ts` (`gw-cell-menu`, inputs `target`; output `closed`). React's items: copy and copy with headers, filter by value, pins, autosize, export, plus `getContextMenuItems`. It reuses `components/Menu`.
- Modify:
  - `GridContext.ts`: `openCellMenu`;
  - `Cell.ts`: `contextmenu` opens the menu when `cellContextMenu` is on (setting the focused cell outside the range);
  - `DataGrid.ts`: the `cellMenu` signal, the ContextMenu / Shift+F10 key listener (browser only) and `<gw-cell-menu>`.
- Twin (`patch`): `CellMenu.spec.ts` (11).

- [ ] **Steps:** FAIL → implement → PASS ×3 → **Commit** `feat(ui): add the cell menu`

### Task 7: Fix the React findings (pre-approved)

Each fix gets a failing test first, in `tests/components/ReactFindings.spec.ts`. In FEATURE_PARITY "Findings in React" the status becomes "fixed in Angular (approved 2026-12-19)", and DECISIONS gets a row per fix.

1. **Nested grids with overlapping row ids.**
   - Row lookups in `DataGrid.focusCell`, the focused-cell effect, the page effect, row-drag `refocus`, `injectRowDrag.targetAt` and the ContextMenu anchor take only this grid's rows.
   - Use a helper `ownRow(scrollEl, rowId)` in `components/layout.ts` that skips a match whose closest `[role=grid],[role=treegrid]` is not `scrollEl`.
   - Test: `'a nested grid with the same row ids never takes the outer grid's focus'`.
2. **`rowDrag` turned off mid-drag.** `injectRowDrag` ends the drag, with no drop, when `enabled` turns false. Test: `'turning rowDrag off mid keyboard drag releases the keys'`.
3. **The group panel announcement.** A panel drop says `Dropped column X on the group-by panel.`, matching React's own drag-over wording. Test: update the 4c GroupPanel test.
4. **The detail panel's row number.** It counts pinned top rows and the page offset, as the row's `aria-rowindex` does. Test: `'a detail panel's row number matches its row with pinned rows and pages'`.

- [ ] **Steps:** FAIL ×4 → fix → PASS ×3 → **Commit** `fix: resolve the React findings in the Angular port`

### Task 8: SSR, docs and the definition of done

- **SSR:** `tests/ssr/ssr.test.ts` adds `'renders editable cells, row editing and the fill handle on the server'`.
- **Docs:** FEATURE_PARITY (the 4d twins, props, ref rows and `startEditing`), DECISIONS ("Editing (Phase 4d)"), a changeset (minor: "cell and row editing, undo, paste and clear, fill handle, cell menu").
- **Definition of done:** `pnpm lint && pnpm typecheck && pnpm build && pnpm test && pnpm size && pnpm check:drift`, plus `check:pack`, `test:scripts` and the whole `test:e2e:docker` run.
- **Leftovers:** grep for `it.skip`, `test.todo` and "4d"; none may remain.
- **Wrap-up:**
  1. Run the final review with a fresh reviewer and do one fix pass.
  2. Delete the ledger.
  3. Push `feat/ui-editing`.
  4. Open the PR against `feat/ui-rows`.
- **Commit:** `feat: ship editing`
