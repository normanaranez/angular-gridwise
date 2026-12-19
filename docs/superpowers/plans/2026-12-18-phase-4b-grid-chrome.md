# Phase 4b: Keyboard, menus, filters, toolbar, sidebar and column drag Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `<gw-data-grid>` gets React's keyboard model and grid hotkeys, header menu, column and floating filters, filter chips, toolbar (search, export, density, undo/redo, views, shortcuts), shortcuts dialog, sidebar (columns, filters, row groups, views) and column drag and drop. The 9 React twins listed for 4b pass.

**Architecture:** Same as 4a. There is one standalone OnPush component per React component, at React's path (`.tsx` → `.ts`, drift `exempt` "rewritten for Angular"). Each reads `GRID_UI`. Markup, ARIA and Tailwind classes match React's 1:1. React's `useGridHotkeys` becomes `injectGridHotkeys` in the same file (`patch`). dnd-kit becomes `@angular/cdk/drag-drop`, plus the Phase 1 keyboard-drag bridge (DECISIONS "Bridges and findings for Phase 4"). Popovers and dialogs render into the grid's portal element, as React's `createPortal(…, portal)` does.

**Tech Stack:** Angular 22 signals, `@tanstack/angular-hotkeys` (`injectHotkeys`, `injectFormatForDisplay`), `@tanstack/angular-pacer` (search debounce), `@angular/cdk/drag-drop`, Vitest + Testing Library, Playwright for drag.

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md` (§5.2 CDK row, §5.3 `toolbar` mapping, §5.4). The 4a plan's "Phase 4 split" table fixes this sub-phase's scope and twins.

## Global Constraints

- Everything in the 4a plan's Global Constraints still holds: selector prefix `gw`, OnPush and signals, markup matching React's 1:1, the size budget rule, and CLAUDE.md rules 1, 6, 9 and 10.
- `toolbar` keeps its 4a type, `TemplateRef<{ $implicit: TemplateRef<unknown> }>`. The content form is `<ng-template gwToolbar let-defaultToolbar>` (directive `DataGridToolbar`, **public API: needs the user's yes before Task 4**). As with the state templates, the input wins over content.
- Every effect that starts I/O or calls app code (outputs, function inputs such as `getFilterOptions`) runs only in the browser (`isPlatformBrowser`). This is the 4a review lesson.
- A popover or dialog renders into the grid's portal div, closes on Escape and on an outside pointerdown, and returns focus to its trigger, as React's `Popover` does. It holds no `document` listener after it closes or the grid is destroyed.
- Hotkeys are scoped to the grid element (`target`), never `document`. They use React's `ignoreInputs` choices, and React's `closest('[data-dg-detail]')` guard stays in the run wrapper.
- CDK drag: `dragStartThreshold: 6`; `cdkDropListLockAxis="x"` only when the group panel is off (4c turns it on); a drop is ignored when `isPointerOverContainer` is false. Keyboard drag: Space picks up, arrows move among siblings, Space/Enter drops, Escape cancels, announced with React's locale strings through the Announcer.
- Twins keep React's test names and assertions. One test out of scope here, ApiRenames `'detailExpandMode and onDetailExpandedChange work like expandMode and onDetailToggle'`, is written as `it.todo` with a `// 4c` comment.

## Review Focus

1. **Two grids on one page.** A hotkey, menu, filter or sidebar action in one grid never touches the other, and each grid's popovers render in its own portal. Pinned in Task 1 (`'a hotkey in one grid leaves a second grid alone'`) and Task 2 (`'a header menu opens in its own grid's portal'`).
2. **Typing in the grid's own inputs.** Letters, Space and arrows typed into the search box, a filter input or a views rename field go into the field. They do not trigger grid shortcuts, sort, or move cell focus. Pinned in Task 4 (`'typing in the search box triggers no grid shortcut'`).
3. **Destroy with a popover or dialog open.** Destroying the grid while the header menu, a column filter, the export menu or the shortcuts dialog is open removes it, leaves no listener on `document`, and throws nothing. Pinned in Task 2 (`'destroying the grid with a menu open removes it and its document listener'`).
4. **Column drop outside its list.** A header dropped over another column group, outside the header, or with Escape snaps back with no `columnOrderChange`. Pinned in Task 6's e2e with `--repeat-each=5`.
5. **Server rendering with chrome.** A grid with toolbar, floating filters, sidebar open and the views tab renders on the server without touching `document`/`window` and without calling `getFilterOptions`. Pinned in Task 7's SSR case.

---

### Task 1: Keyboard navigation and grid hotkeys

**Files:**
- Modify (`patch`): `features/hotkeys/useGridHotkeys.ts` adds `injectGridHotkeys(root: Signal<HTMLElement | undefined>, scroll: Signal<HTMLElement | undefined>, options: () => HotkeysOptions | undefined, handlers: () => GridHotkeyHandlers): void`, React's `useGridHotkeys` on `injectHotkeys`. It removes the two `no-unused-vars` disables.
- Modify: `DataGrid.ts` ports React's `isGridTarget`, `navigate`, `getFocusedColumnId`, `alignFocused`, the printable-key capture listener (it calls `editing.start` only when a column is editable; the editor itself renders in 4d), and the `actions` map from React's `useGridHotkeys` call. UI-opening actions set the state that later tasks read: `openFilter` → `filterOpenFor`, `export` → `exportMenuOpen = signal(false)`, `toggleSidebar` → `grid.actions.toggleSidebar()`, `openShortcuts`.
- Modify: `components/Header/HeaderCell.ts` adds Enter and Shift+Enter sorting, as in React's `HeaderCell` keydown.
- Twins (`patch`, a new file each): `tests/components/DataGridBehaviour.spec.ts` (its `CellErrorBoundary`, `RTL` and `sorting from the header` blocks now; the rest in Tasks 2–4) and `tests/components/ApiRenames.spec.ts` (`default hotkeys`, `cellSelection={false}`, `loadMoreThreshold`, `ref selectAll and expandAll`, `column events` except the drag-driven `onColumnOrderChange`, which comes in Task 6).
- Test (Angular-only): `tests/components/Keyboard.spec.ts`.

**Interfaces:**
- Produces: `GridUiContextValue.exportMenuOpen: WritableSignal<boolean>`, `GridUiContextValue.searchEl: WritableSignal<HTMLInputElement | undefined>` (already declared; Task 4 sets it), and `formatHotkey` (exists).

- [ ] **Step 1:** Write the twin blocks listed above and `Keyboard.spec.ts`:
  - `'arrow keys move the focused cell and Shift+arrow extends the range'`;
  - `'Home, End, PageUp and PageDown move as React does'`;
  - `'Mod+C copies the selected range as tab-separated text'` (stub `navigator.clipboard.writeText`);
  - `'Ctrl+Shift+L/E/R align the focused column'`;
  - `'a hotkey in one grid leaves a second grid alone'` (Review Focus 1).
- [ ] **Step 2:** Run them. Expected: FAIL (no keyboard handling).
- [ ] **Step 3:** Implement `injectGridHotkeys` and the `DataGrid` wiring. Run `node scripts/check-core-drift.mjs --write`.
- [ ] **Step 4:** PASS, three runs; the full library suite is green.
- [ ] **Step 5: Commit** `feat(ui): add keyboard navigation and the grid hotkeys`

### Task 2: Popover, menu and header menu

**Files:**
- Create: `components/Menu/Popover.ts`. It is `gw-popover`, with inputs `anchor: HTMLElement`, `open: boolean`, `placement`, `className` and output `closed`. It renders the content into `ui.portal()` with React's positioning, flip and clamp. It closes on Escape and on an outside pointerdown, and returns focus to the anchor. Its listeners are removed on close and on destroy.
- Create: `components/Menu/Menu.ts`. It is `gw-menu`, with input `entries: MenuEntry[]` (React's `MenuEntry` type, exported from this file). It has React's roving focus and type-ahead, and applies `classNames.menu`.
- Create: `components/Header/HeaderMenu.ts`, React's menu items (sort, align cell/header, pin, autosize, fit, hide, group by) built from the same locale keys.
- Modify: `HeaderCell.ts` / `HeaderGroupRow.ts` open the menu from the existing button; their filter button opens nothing until Task 3.
- Twins (`patch`): `DataGridBehaviour.spec.ts` adds the `alignment independence` block (6) and the `header popovers` block (`'choosing a header menu item does not sort the column'`, `'the menu sort items sort as labelled'`; its filter test comes in Task 3). `tests/components/FitColumns.spec.ts` (7). `tests/components/ClassNames.spec.ts` adds `'classNames.menu styles the grid menus'`.
- Test (Angular-only): `tests/components/Popover.spec.ts`:
  - `'Escape closes the menu and focuses its button'`;
  - `'a pointerdown outside closes it'`;
  - `'a header menu opens in its own grid's portal'` (Review Focus 1);
  - `'destroying the grid with a menu open removes it and its document listener'` (Review Focus 3; spy on `document.removeEventListener`).

- [ ] **Step 1:** Write the tests listed above.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the three components.
- [ ] **Step 4:** PASS, three runs; the full suite is green.
- [ ] **Step 5: Commit** `feat(ui): add the popover, the menu and the header menu`

### Task 3: Column filters, floating filters and filter chips

**Files:**
- Create: `features/filter/ColumnFilter.ts` (`gw-column-filter`, inside a `gw-popover`, opened by the header filter button or by `filterOpenFor`); `features/filter/filters/{TextFilter,NumberFilter,DateFilter,SetFilter,shared}.ts`; `components/Header/FilterRow.ts` (floating filters, `classNames.filterCell` and the deprecated `filterRow` slot).
- Modify: `features/filter/FilterChips.ts`. It keeps `describeFilter` (`patch`) and adds the `gw-filter-chips` component, which DataGrid renders above the scroll area like React.
- `SetFilter` calls `getFilterOptions(columnId, { signal, filters, globalFilter })` from a browser-only effect. The effect aborts the previous request on change and on destroy, and re-asks when other filters or the search change (React's `getFilterOptions context stays current`).
- Twins (`patch`): `tests/components/NumberDateFilters.spec.ts` (3). `ClassNames.spec.ts` adds `'classNames.filterCell styles each floating filter cell (filterRow still works until 1.0)'`. `DataGridBehaviour.spec.ts` adds `'clicking inside the column filter popover does not sort the column'`. `ApiRenames.spec.ts` adds the two `getFilterOptions` blocks.
- Test (Angular-only): `tests/components/ColumnFilter.spec.ts`:
  - `'a text filter filters as you type and its chip clears it'`;
  - `'the set filter lists distinct values and Select all toggles them'`;
  - `'a floating filter and the column filter show the same value'`.

- [ ] **Step 1:** Write the tests listed above.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the filter components and chips.
- [ ] **Step 4:** PASS, three runs; the full suite is green.
- [ ] **Step 5: Commit** `feat(ui): add column filters, floating filters and filter chips`

### Task 4: Toolbar, search, export menu and shortcuts dialog

**Prerequisite:** the user has approved `DataGridToolbar` (see Global Constraints).

**Files:**
- Create: `components/Toolbar/Toolbar.ts` (`gw-toolbar`, input `controls: ToolbarControls | undefined`, input `viewsEnabled: boolean`; React's controls and order); `features/filter/GlobalSearch.ts` (debounced with `injectDebouncer`, React's wait, Escape and clear behaviour; it sets `ui.searchEl`); `features/export/ExportMenu.ts`; `components/Overlay/ShortcutsDialog.ts` (a modal in the portal, focus trap, Escape, labels from `formatHotkey`).
- Modify: `components/templates.ts` adds `DataGridToolbar` (`ng-template[gwToolbar]`, context `{ $implicit: TemplateRef<unknown> }` with `ngTemplateContextGuard`). `DataGrid.ts` renders `toolbar ?? contentToolbar` with the default toolbar as its context, or else the default toolbar when `showToolbar`. `index.ts` exports `DataGridToolbar`.
- Twins (`patch`): `tests/components/ToolbarControls.spec.ts` (5); `DataGridBehaviour.spec.ts` adds the `global search` block (5); `tests/components/ExternalControls.spec.ts` adds `'ref.setSearch filters the rows, and the toolbar search box shows the text'` and `'ref.openShortcuts opens the keyboard shortcuts dialog without a toolbar'`.
- Test (Angular-only): `tests/components/Toolbar.spec.ts`:
  - `'gwToolbar wraps the default toolbar'`;
  - `'the toolbar input wins over gwToolbar'`;
  - `'typing in the search box triggers no grid shortcut'` (Review Focus 2);
  - `'the shortcuts dialog closes on Escape and returns focus'`.

- [ ] **Step 1:** Write the tests listed above.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** PASS, three runs; the full suite is green.
- [ ] **Step 5: Commit** `feat(ui): add the toolbar, global search, export menu and shortcuts dialog`

### Task 5: Sidebar and views panel

**Files:**
- Create: `components/Sidebar/{ColumnsSidebar,SidebarTree,FiltersPanel,RowGroupsSection,ViewsPanel}.ts`. They have React's button strip, panels, focus return through `returnFocus` (DataGrid's existing `sidebarOpener`), and arrow keys between tabs. The SidebarTree's reorder handle stays inert until Task 6.
- Modify: `DataGrid.ts` renders the sidebar left or right from `sidebar.position`, using the existing `sidebarTabs` / `chosenTab` / `sidebarEnabled`. `Toolbar.ts` gets the Views button and popover when `viewsEnabled`.
- Twins (`patch`): `tests/components/SidebarTabs.spec.ts` (18), `tests/components/ViewsPanel.spec.ts` (8), and `ExternalControls.spec.ts`'s remaining 6.

- [ ] **Step 1:** Write the twins.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** PASS, three runs; the full suite is green.
- [ ] **Step 5: Commit** `feat(ui): add the sidebar and the views panel`

### Task 6: Column drag and drop

**Files:**
- Create: `features/dnd/HeaderDndContext.ts`, React's `ColumnDndContext` on CDK. It is a `gwColumnDnd` directive on the header (and on the sidebar tree) with `cdkDropList` per column group (siblings only), and `onMove(columnId, toIndex, parentId)`, React's `onHeaderDrop`. It also holds the keyboard-drag bridge (Space/arrows/Enter/Escape) and its announcements and screen-reader instructions, with the locale strings React gives dnd-kit, through `ui.announce`.
- Modify: `HeaderGroupRow.ts` / `HeaderCell.ts` (`cdkDrag` on draggable headers, React's `aria-roledescription` and instructions); `SidebarTree.ts` (vertical lists); `DataGrid.ts` (`onHeaderDrop` from React, which emits `columnOrderChange`).
- Twin: `ApiRenames.spec.ts` adds `'onColumnOrderChange gets the new order and the moved column'`, driven by the keyboard bridge, as React drives dnd-kit's KeyboardSensor.
- Test (Angular-only): `tests/components/ColumnDrag.spec.ts`:
  - `'Space, ArrowRight, Space moves a column right and announces it'`;
  - `'Escape cancels a keyboard drag'`;
  - `'a column cannot leave its group'`;
  - `'the sidebar tree reorders with the keyboard'`.
- e2e: a test page `projects/docs/src/app/spike/spike-grid.ts` at route `spike/grid` (a grouped-column grid with the sidebar open), and `e2e/header-drag.spec.ts`:
  - pointer reorder;
  - no drag under 6 px;
  - a drop over another group or outside the header snaps back with no order change (Review Focus 4);
  - sidebar drag.
  Run it with `--repeat-each=5`. It replaces `e2e/spike-cdk-drag.spec.ts` and the spike pages it used (the DECISIONS note says they stay until now).

- [ ] **Step 1:** Write `ColumnDrag.spec.ts`, the ApiRenames test and the e2e spec.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** PASS, three runs. `pnpm test:e2e:docker e2e/header-drag.spec.ts --repeat-each=5` is green.
- [ ] **Step 5: Commit** `feat(ui): drag columns in the header and the sidebar`

### Task 7: SSR, docs and the definition of done

**Files:**
- Modify: `tests/ssr/ssr.test.ts` adds `'renders the toolbar, floating filters and an open sidebar on the server'` (Review Focus 5). It asserts that `getFilterOptions` was not called.
- Modify: `docs/FEATURE_PARITY.md` (the 4b components, twins, props and ref rows), `docs/DECISIONS.md` (a "Grid chrome (Phase 4b)" section: popover portal, CDK and the keyboard bridge, `injectGridHotkeys`, `gwToolbar`), and the drift manifest (every new component `exempt` with a reason; twins `patch`).
- Changeset: `minor`, "toolbar, header menu, filters, sidebar, shortcuts dialog, keyboard and column drag".

- [ ] **Step 1:** Write the SSR case. Run `pnpm build:lib && pnpm test:ssr`. Expected: FAIL only if a component touches the DOM on the server; fix it with a guard.
- [ ] **Step 2:** Update the docs, the manifest and the changeset.
- [ ] **Step 3:** Run the definition of done (`pnpm lint && pnpm typecheck && pnpm build && pnpm test && pnpm size && pnpm check:drift`), plus `pnpm check:pack`, `pnpm test:scripts` and the whole `pnpm test:e2e:docker`. Expected: all green. Size limits follow the rule.
- [ ] **Step 4: Commit** `feat: ship the grid chrome`. Then run the final whole-branch review, apply the fix pass, push `feat/ui-chrome` and open the PR against `feat/ui-shell`.
