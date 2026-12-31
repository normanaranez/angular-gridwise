import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  type OnInit,
  output,
  PLATFORM_ID,
  runInInjectionContext,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { injectWarnOnce } from './core/warnOnce';
import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import { injectFormatForDisplay } from '@tanstack/angular-hotkeys';
import type { RowData } from '@tanstack/angular-table';
import type {
  CellEventParams,
  EditMove,
  ConfigChangeMeta,
  DataGridProps,
  DataGridRef,
  ExportOptions,
  FilterItem,
  GridColumn,
  GridColumnDef,
  GridConfig,
  GridLocale,
  GridRow,
  PaginationState,
  PinSide,
  RowDropEvent,
  SelectionState,
  SidebarTab,
  SortItem,
} from './types';
import type { ViewsApi } from './features/persistence/views';
import {
  buildExportHeaderRows,
  countVisible,
  defaultTheme,
  exportCsv,
  filterSelected,
  fitWidths,
  formatValue,
  getCopyValue,
  getExportValue,
  groupInsertIndex,
  innerWidth,
  isServerNode,
  mergeBounds,
  mergeExportOptions,
  parseConfig,
  pickExportColumns,
  rangeToMatrix,
  resolveHotkeys,
  resolveSidebarTabs,
  resolveTheme,
  themeToCssVars,
  toTsv,
  TREE_COLUMN_ID,
  writeClipboard,
  type ExportTable,
  type NavigationKey,
} from '@gridwise/core';
import type { TreeState } from './features/tree/useTreeData';
import { injectDataGrid, type DataGridInstance } from './core/useDataGrid';
import { isSystemColumn } from './core/columns';
import { GRID_UI, type GridUiContextValue } from './components/GridContext';
import type { ColumnLayout } from './components/layout';
import { ownElement } from './components/rows';
import { Header } from './components/Header/Header';
import { VirtualBody, LOADING_MORE_ROWS } from './components/Body/VirtualBody';
import { Empty, ErrorState, Loading } from './components/Overlay/Overlays';
import { DataGridDetail, DataGridEmptyState, DataGridErrorState, DataGridLoadingState, DataGridToolbar } from './components/templates';
import { Toolbar } from './components/Toolbar/Toolbar';
import { Pager } from './features/pagination/Pager';
import { PinnedRows } from './features/pinnedRows/PinnedRows';
import { GroupPanel } from './features/grouping/GroupPanel';
import { ShortcutsDialog } from './components/Overlay/ShortcutsDialog';
import { ColumnsSidebar } from './components/Sidebar/ColumnsSidebar';
import { ColumnDndContext, GROUP_PANEL_ID, type DropRect } from './features/dnd/HeaderDndContext';
import { CDK_DRAG_CONFIG, type DragDropConfig } from '@angular/cdk/drag-drop';
import { injectGridVirtualizer } from './features/virtual/useGridVirtualizer';
import { injectGridHotkeys } from './features/hotkeys/useGridHotkeys';
import { toggleGroupRow } from './features/grouping/toggleGroup';
import { injectThemeContext } from './theme/ThemeProvider';
import { injectRowDrag } from './features/rowDrag/useRowDrag';
import { injectFillHandle } from './features/fill/useFillHandle';
import { CellMenu, type CellMenuTarget } from './features/menu/CellMenu';
import { createDragColumn } from './features/rowDrag/DragColumn';
import { RowDragPreview } from './features/rowDrag/RowDragPreview';
import { injectStickyStacks } from './features/pinnedRows/useStickyStacks';
import { createSelectionColumn } from './features/selection/SelectionColumn';
import { createExpandColumn, detailModeOf, detailToggleOf, setAllDetails, setDetail, type DetailTable } from './features/detail/useMasterDetail';
import { FooterTotals } from './features/grouping/FooterTotals';
import { SelectionSummary } from './features/selection/SelectionSummary';
import { Announcer } from './components/Announcer';
import { FilterChips } from './features/filter/FilterChips';
import type { EditingInternal } from './features/editing/useCellEditing';

function sumSizes<TData extends RowData>(cols: GridColumn<TData>[]): number {
  let s = 0;
  for (const c of cols) s += c.getSize();
  return s;
}

/**
 * Angular: `<gw-data-grid>` is an element between the app's container and the grid's root. A percentage is relative to
 * the container, so the element takes it and the root fills the element; any other size is the root's own.
 */
const isRelative = (size: number | string): size is string => typeof size === 'string' && size.includes('%');
const hostSize = (size: number | string): string => (isRelative(size) ? size : 'auto');
const rootSize = (size: number | string): string => (typeof size === 'number' ? `${size}px` : isRelative(size) ? '100%' : size);

/**
 * Footer row count. In tree mode the visible rows (including folder rows and
 * excluding collapsed ones) don't compare with the data length, so count the
 * whole filtered tree against the whole tree instead.
 */
function footerCount<TData>(tree: TreeState<TData> | null, shown: number, total: number | undefined, locale: GridLocale): string {
  if (!tree) return locale.rowsCount(shown, total);
  const all = tree.model.all.length;
  const kept = countVisible(tree.visible);
  return kept === all ? locale.rowsCount(all, undefined) : locale.rowsCount(kept, all);
}

/** Keys and pastes aimed at the grid or a cell, not at an editor or a control inside a cell, header or detail panel. */
const INTERACTIVE =
  '[data-dg-detail], .dg-editor-wrap, input, select, textarea, button, a[href], [contenteditable="true"], [tabindex]:not([role="gridcell"]):not([role="grid"]):not([role="treegrid"])';
function isGridTarget(target: EventTarget | null, grid: HTMLElement): boolean {
  if (!(target instanceof HTMLElement) || !grid.contains(target)) return false;
  const hit = target.closest(INTERACTIVE);
  return !hit || !grid.contains(hit);
}

/**
 * The data grid component.
 *
 * @example
 * <gw-data-grid [columns]="columns" [data]="rows" [getRowId]="getRowId" />
 */
@Component({
  selector: 'gw-data-grid',
  imports: [Header, VirtualBody, Loading, Empty, ErrorState, FooterTotals, SelectionSummary, Announcer, FilterChips, Toolbar, ShortcutsDialog, ColumnsSidebar, NgTemplateOutlet, ColumnDndContext, Pager, PinnedRows, GroupPanel, RowDragPreview, CellMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: GRID_UI, useFactory: () => inject(DataGrid).ui },
    // React's PointerSensor activation distance.
    { provide: CDK_DRAG_CONFIG, useValue: { dragStartThreshold: 6, previewContainer: 'parent' } satisfies DragDropConfig },
  ],
  host: {
    // `aria-label` names the grid element inside; the host carries no label and no role.
    '[attr.aria-label]': 'null',
    style: 'display: block',
    // Read by the rule for `gw-data-grid` in styles.css.
    '[style.--dg-host-width]': 'width() == null ? "var(--dg-host-fill)" : hostSize(widthValue())',
    '[style.--dg-host-height]': 'hostSize(heightValue())',
  },
  template: `
    <div
      #root
      [attr.dir]="dir() ?? null"
      [attr.data-dg-mode]="resolvedColorMode()"
      [attr.data-dg-theme]="resolvedTheme().name"
      [attr.data-dg-density]="density()"
      [class]="'dg-root relative flex flex-col overflow-hidden border border-dg-border ' + (classNamesValue().root ?? '')"
      [style]="rootStyle()"
    >
      <ng-template #defaultToolbar><gw-toolbar [controls]="toolbarControls()" [viewsEnabled]="viewsEnabled()" /></ng-template>
      <ng-template #noToolbar></ng-template>
      @if (toolbarTemplate(); as t) {
        <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: showToolbar() !== false ? defaultToolbar : noToolbar }" />
      } @else if (showToolbar() !== false) {
        <ng-container [ngTemplateOutlet]="defaultToolbar" />
      }
      <ng-container [gwColumnDnd]="onHeaderDrop" [gwColumnDndAxis]="groupPanelShown() ? 'free' : 'horizontal'">
      @if (groupPanelShown()) {
        <div gw-group-panel></div>
      }
      <gw-filter-chips />
      @if (showSelectAllAcrossPages()) {
        <div role="status" class="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs">
          <span>{{ grid.locale.rowsSelected(grid.selection.state.mode === 'some' ? grid.selection.state.selectedIds.length : 0) }}</span>
          <button type="button" class="font-semibold text-dg-accent underline" (click)="grid.selection.selectAllAcrossPages()">
            {{ grid.locale.selectAllAcrossPages(grid.data.totalCount) }}
          </button>
        </div>
      }
      @if (grid.selection.state.mode === 'all') {
        <div role="status" class="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs">
          <span>{{ grid.locale.allRowsSelected(grid.selection.count) }}</span>
          <button type="button" class="font-semibold text-dg-accent underline" (click)="grid.selection.clear()">{{ grid.locale.clearSelection }}</button>
        </div>
      }
      <div class="flex min-h-0 flex-1">
        @if (sidebarEnabled() && sidebarLeft()) {
          <gw-columns-sidebar
              [options]="sidebarOptions()"
              [tabs]="sidebarTabs()"
              [open]="showSidebar()"
              [tab]="sidebarTab()"
              (tabChange)="chosenTab.set($event)"
              [returnFocus]="sidebarReturnFocus"
            />
        }
        <div
          #scroll
          [attr.role]="grid.tree || grid.grouped ? 'treegrid' : 'grid'"
          [attr.tabindex]="focusedKey() ? -1 : 0"
          [attr.aria-label]="ariaLabel() ?? grid.locale.grid"
          [attr.aria-rowcount]="headerRowCount() + pinnedTopCount() + dataRowCount() + pinnedBottomCount()"
          [attr.aria-colcount]="layout().displayColumns.length"
          [attr.aria-multiselectable]="selectionModeValue() === 'multiple' || null"
          [attr.aria-busy]="grid.data.isFetching || null"
          (focus)="onScrollFocus($event)"
          class="relative min-w-0 flex-1 overflow-auto outline-none"
          style="overflow-anchor: none"
          [style.scrollbar-gutter]="fitColumns() ? 'stable' : null"
        >
          <ng-template #headerTpl><div gw-header></div></ng-template>
          @if (pinnedTopCount()) {
            <!-- One sticky block, so the pinned rows sit right under the header whatever its height. -->
            <div data-dg-sticky="top" class="sticky top-0 z-30">
              <ng-container *ngTemplateOutlet="headerTpl" />
              <div gw-pinned-rows side="top" [rowIndexStart]="headerRowCount() + 1"></div>
            </div>
          } @else {
            <ng-container *ngTemplateOutlet="headerTpl" />
          }
          @if (isInitialLoading()) {
            @if (loadingTemplate(); as t) {
              <div gw-loading [content]="t"></div>
            } @else {
              <div aria-busy="true" class="relative" [style.height.px]="rowHeightValue() * 8">
                @for (i of skeletonRows; track i) {
                  <div
                    class="absolute start-0 flex items-center border-b border-dg-border"
                    [style.top.px]="i * rowHeightValue()"
                    [style.height.px]="rowHeightValue()"
                    [style.width.px]="layout().totalWidth"
                  >
                    @for (c of layout().displayColumns.slice(0, 12); track c.id) {
                      <div class="dg-cell shrink-0" [style.width.px]="c.getSize()"><div class="dg-skeleton h-3 w-3/4 rounded"></div></div>
                    }
                  </div>
                }
              </div>
            }
          } @else if (grid.data.status === 'error' && grid.rows.length === 0) {
            <div gw-error-state [error]="grid.data.error" [retry]="grid.data.retry" [render]="errorTemplate()"></div>
          } @else if (isEmpty()) {
            <div gw-empty [content]="emptyTemplate()"></div>
          } @else {
            <div gw-virtual-body [threshold]="loadMoreThresholdValue()"></div>
          }
          @if (grid.data.status === 'error' && grid.rows.length > 0) {
            <div gw-error-state [error]="grid.data.error" [retry]="grid.data.retry" [render]="errorTemplate()"></div>
          }
          @if (pinnedBottomCount()) {
            <div data-dg-sticky="bottom" class="sticky bottom-0 z-20">
              <div gw-pinned-rows side="bottom" [rowIndexStart]="headerRowCount() + pinnedTopCount() + dataRowCount() + 1"></div>
              @if (showFooterTotals()) {
                <div gw-footer-totals></div>
              }
            </div>
          } @else if (showFooterTotals()) {
            <div gw-footer-totals></div>
          }
        </div>
        @if (sidebarEnabled() && !sidebarLeft()) {
          <gw-columns-sidebar
              [options]="sidebarOptions()"
              [tabs]="sidebarTabs()"
              [open]="showSidebar()"
              [tab]="sidebarTab()"
              (tabChange)="chosenTab.set($event)"
              [returnFocus]="sidebarReturnFocus"
            />
        }
      </div>
      </ng-container>
      @if (grid.pagination) {
        <nav gw-pager></nav>
      }
      <div class="flex items-center justify-between border-t border-dg-border px-2 py-1 text-xs text-dg-muted" aria-live="polite">
        <span>{{ footerText() }}</span>
        @if (showSelectionSummary()) {
          <gw-selection-summary style="margin-inline-start: auto" />
        }
        <span>{{ grid.data.status === 'loadingMore' ? grid.locale.loadingMore : '' }}{{ grid.selection.count ? ' ' + grid.locale.rowsSelected(grid.selection.count) : '' }}</span>
      </div>
      @if (hasEditableColumns() || rowDrag()) {
        <div gw-announcer></div>
      }
      @if (rowDrag()) {
        <div gw-row-drag-preview></div>
      }
      @if (shortcutsOpen()) {
        <gw-shortcuts-dialog (closed)="shortcutsOpen.set(false)" />
      }
      @if (cellMenu(); as target) {
        <gw-cell-menu [target]="target" (closed)="cellMenu.set(null)" />
      }
      <div #portal></div>
    </div>
  `,
})
export class DataGrid<TData extends RowData> implements OnInit, DataGridRef<TData> {
  /* -------------------------------- inputs ------------------------------- */

  readonly columns = input.required<DataGridProps<TData>['columns']>();
  readonly data = input<DataGridProps<TData>['data']>();
  readonly fetchPage = input<DataGridProps<TData>['fetchPage']>();
  readonly dataSource = input<DataGridProps<TData>['dataSource']>();
  readonly fetchAllForExport = input<DataGridProps<TData>['fetchAllForExport']>();
  readonly getFilterOptions = input<DataGridProps<TData>['getFilterOptions']>();
  readonly pageSize = input<DataGridProps<TData>['pageSize']>();
  readonly pagination = input<DataGridProps<TData>['pagination']>();
  readonly pageSizeOptions = input<DataGridProps<TData>['pageSizeOptions']>();
  readonly pinnedTopRows = input<DataGridProps<TData>['pinnedTopRows']>();
  readonly pinnedBottomRows = input<DataGridProps<TData>['pinnedBottomRows']>();
  readonly cellContextMenu = input<DataGridProps<TData>['cellContextMenu']>();
  readonly rowDrag = input<DataGridProps<TData>['rowDrag']>();
  readonly canDropRow = input<DataGridProps<TData>['canDropRow']>();
  readonly fillHandle = input<DataGridProps<TData>['fillHandle']>();
  readonly loadMoreThreshold = input<DataGridProps<TData>['loadMoreThreshold']>();
  readonly getRowId = input.required<DataGridProps<TData>['getRowId']>();
  readonly manualSorting = input<DataGridProps<TData>['manualSorting']>();
  readonly manualFiltering = input<DataGridProps<TData>['manualFiltering']>();
  readonly rowHeight = input<DataGridProps<TData>['rowHeight']>();
  readonly dynamicRowHeight = input<DataGridProps<TData>['dynamicRowHeight']>();
  readonly overscan = input<DataGridProps<TData>['overscan']>();
  readonly columnOverscan = input<DataGridProps<TData>['columnOverscan']>();
  readonly height = input<DataGridProps<TData>['height']>();
  readonly width = input<DataGridProps<TData>['width']>();
  readonly fitColumns = input<DataGridProps<TData>['fitColumns']>();
  readonly defaultColumn = input<DataGridProps<TData>['defaultColumn']>();
  readonly columnRenaming = input<DataGridProps<TData>['columnRenaming']>();
  readonly selectionMode = input<DataGridProps<TData>['selectionMode']>();
  readonly checkboxSelection = input<DataGridProps<TData>['checkboxSelection']>();
  readonly isRowSelectable = input<DataGridProps<TData>['isRowSelectable']>();
  readonly cellSelection = input<DataGridProps<TData>['cellSelection']>();
  readonly copyHeaders = input<DataGridProps<TData>['copyHeaders']>();
  readonly floatingFilters = input<DataGridProps<TData>['floatingFilters']>();
  readonly filterConditions = input<DataGridProps<TData>['filterConditions']>();
  readonly dateFilterPresets = input<DataGridProps<TData>['dateFilterPresets']>();
  readonly exportDefaults = input<DataGridProps<TData>['exportDefaults']>();
  readonly showToolbar = input<DataGridProps<TData>['showToolbar']>();
  readonly toolbarControls = input<DataGridProps<TData>['toolbarControls']>();
  readonly theme = input<DataGridProps<TData>['theme']>();
  readonly colorMode = input<DataGridProps<TData>['colorMode']>();
  readonly locale = input<DataGridProps<TData>['locale']>();
  readonly dir = input<DataGridProps<TData>['dir']>();
  readonly classNames = input<DataGridProps<TData>['classNames']>();
  readonly sidebar = input<DataGridProps<TData>['sidebar']>();
  readonly initialConfig = input<DataGridProps<TData>['initialConfig']>();
  readonly config = input<DataGridProps<TData>['config']>();
  readonly storage = input<DataGridProps<TData>['storage']>();
  readonly storageKey = input<DataGridProps<TData>['storageKey']>();
  readonly configVersion = input<DataGridProps<TData>['configVersion']>();
  readonly migrate = input<DataGridProps<TData>['migrate']>();
  /** Built-in views (React's `views` prop). The public `views` property is the live views API. */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- React's prop name; `views` is the live views API (spec §5.4)
  readonly builtInViews = input<DataGridProps<TData>['views']>(undefined, { alias: 'views' });
  readonly hotkeys = input<DataGridProps<TData>['hotkeys']>();
  readonly onCellContextMenu = input<DataGridProps<TData>['onCellContextMenu']>();
  readonly getContextMenuItems = input<DataGridProps<TData>['getContextMenuItems']>();
  readonly emptyState = input<DataGridProps<TData>['emptyState']>();
  readonly loadingState = input<DataGridProps<TData>['loadingState']>();
  readonly errorState = input<DataGridProps<TData>['errorState']>();
  readonly toolbar = input<DataGridProps<TData>['toolbar']>();
  readonly onCellEdit = input<DataGridProps<TData>['onCellEdit']>();
  readonly onCellsEdit = input<DataGridProps<TData>['onCellsEdit']>();
  readonly editMode = input<DataGridProps<TData>['editMode']>();
  readonly renderDetail = input<DataGridProps<TData>['renderDetail']>();
  readonly hasDetail = input<DataGridProps<TData>['hasDetail']>();
  readonly detailHeight = input<DataGridProps<TData>['detailHeight']>();
  readonly detailExpandMode = input<DataGridProps<TData>['detailExpandMode']>();
  readonly showGroupPanel = input<DataGridProps<TData>['showGroupPanel']>();
  readonly groupPanelSize = input<DataGridProps<TData>['groupPanelSize']>();
  readonly groupPanelHeight = input<DataGridProps<TData>['groupPanelHeight']>();
  readonly showFooterTotals = input<DataGridProps<TData>['showFooterTotals']>();
  readonly showSelectionSummary = input<DataGridProps<TData>['showSelectionSummary']>();
  readonly fetchGroups = input<DataGridProps<TData>['fetchGroups']>();
  readonly groupDefaultExpanded = input<DataGridProps<TData>['groupDefaultExpanded']>();
  readonly treeData = input<DataGridProps<TData>['treeData']>();
  /** Names the grid element; the host never carries it. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /* -------------------------------- outputs ------------------------------ */

  readonly paginationChange = output<PaginationState>();
  readonly rowDrop = output<RowDropEvent<TData>>();
  /** The new layout, so `[(config)]` works. */
  readonly configChange = output<GridConfig>();
  /** The new layout and what changed (React's `onConfigChange(config, change)`). */
  readonly configChangeDetail = output<{ config: GridConfig; change: ConfigChangeMeta }>();
  readonly rowClick = output<{ row: GridRow<TData>; event: MouseEvent }>();
  readonly rowDoubleClick = output<{ row: GridRow<TData>; event: MouseEvent }>();
  readonly cellClick = output<CellEventParams<TData>>();
  readonly sortChange = output<SortItem[]>();
  readonly filterChange = output<{ filters: FilterItem[]; globalFilter: string }>();
  readonly columnOrderChange = output<{ columnOrder: string[]; columnId: string }>();
  readonly columnSizingChange = output<Record<string, number>>();
  readonly columnPinningChange = output<{ columnPinning: { left: string[]; right: string[] }; columnIds: string[]; side: PinSide | false }>();
  readonly columnVisibilityChange = output<Record<string, boolean>>();
  readonly selectionChange = output<{ selection: SelectionState; selectedRows: TData[] }>();
  readonly scrollEnd = output<void>();
  readonly export = output<ExportOptions>();
  readonly renderError = output<{ error: unknown; info: { rowId: string; columnId: string } }>();
  readonly detailExpandedChange = output<{ row: TData; expanded: boolean }>();

  /* ---------------------------- content templates ------------------------ */

  private readonly emptyContent = contentChild(DataGridEmptyState);
  private readonly loadingContent = contentChild(DataGridLoadingState);
  private readonly errorContent = contentChild(DataGridErrorState);
  // An input wins over a content template.
  protected readonly emptyTemplate = computed(() => this.emptyState() ?? this.emptyContent()?.template);
  protected readonly loadingTemplate = computed(() => this.loadingState() ?? this.loadingContent()?.template);
  protected readonly errorTemplate = computed(() => this.errorState() ?? this.errorContent()?.template);
  private readonly toolbarContent = contentChild(DataGridToolbar);
  protected readonly toolbarTemplate = computed(() => this.toolbar() ?? this.toolbarContent()?.template);
  private readonly detailContent = contentChild<DataGridDetail<TData>>(DataGridDetail);
  /** The detail panel template: the `renderDetail` input wins over a `gwDetail` template. */
  private readonly detailTemplate = computed(() => this.renderDetail() ?? this.detailContent()?.template);
  protected readonly viewsEnabled = computed(() => !!this.storage() || !!this.builtInViews()?.length || this.sidebarTabs().includes('views'));

  /* -------------------------------- props -------------------------------- */

  // Angular: React's notification callbacks, emitting the outputs.
  private readonly callbacks: Partial<DataGridProps<TData>> = {
    onPaginationChange: (state) => this.paginationChange.emit(state),
    onRowDrop: (event) => this.rowDrop.emit(event),
    onConfigChange: (config, change) => {
      this.configChange.emit(config);
      this.configChangeDetail.emit({ config, change });
    },
    onRowClick: (row, event) => this.rowClick.emit({ row, event }),
    onRowDoubleClick: (row, event) => this.rowDoubleClick.emit({ row, event }),
    onCellClick: (params) => this.cellClick.emit(params),
    onSortChange: (sorting) => this.sortChange.emit(sorting),
    onFilterChange: (filters, globalFilter) => this.filterChange.emit({ filters, globalFilter }),
    onColumnOrderChange: (columnOrder, meta) => this.columnOrderChange.emit({ columnOrder, columnId: meta.columnId }),
    onColumnSizingChange: (sizing) => this.columnSizingChange.emit(sizing),
    onColumnPinningChange: (columnPinning, meta) => this.columnPinningChange.emit({ columnPinning, ...meta }),
    onColumnVisibilityChange: (visibility) => this.columnVisibilityChange.emit(visibility),
    onSelectionChange: (selection, selectedRows) => this.selectionChange.emit({ selection, selectedRows }),
    onScrollEnd: () => this.scrollEnd.emit(),
    onExport: (options) => this.export.emit(options),
    onRenderError: (error, info) => this.renderError.emit({ error, info }),
    onDetailExpandedChange: (row, expanded) => this.detailExpandedChange.emit({ row, expanded }),
  };

  /** Every input as React's props object. */
  readonly props = computed<DataGridProps<TData>>(() => ({
    columns: this.columns(),
    data: this.data(),
    fetchPage: this.fetchPage(),
    dataSource: this.dataSource(),
    fetchAllForExport: this.fetchAllForExport(),
    getFilterOptions: this.getFilterOptions(),
    pageSize: this.pageSize(),
    pagination: this.pagination(),
    pageSizeOptions: this.pageSizeOptions(),
    pinnedTopRows: this.pinnedTopRows(),
    pinnedBottomRows: this.pinnedBottomRows(),
    cellContextMenu: this.cellContextMenu(),
    rowDrag: this.rowDrag(),
    canDropRow: this.canDropRow(),
    fillHandle: this.fillHandle(),
    loadMoreThreshold: this.loadMoreThreshold(),
    getRowId: this.getRowId(),
    manualSorting: this.manualSorting(),
    manualFiltering: this.manualFiltering(),
    rowHeight: this.rowHeight(),
    dynamicRowHeight: this.dynamicRowHeight(),
    overscan: this.overscan(),
    columnOverscan: this.columnOverscan(),
    height: this.height(),
    width: this.width(),
    fitColumns: this.fitColumns(),
    defaultColumn: this.defaultColumn(),
    columnRenaming: this.columnRenaming(),
    selectionMode: this.selectionMode(),
    checkboxSelection: this.checkboxSelection(),
    isRowSelectable: this.isRowSelectable(),
    cellSelection: this.cellSelection(),
    copyHeaders: this.copyHeaders(),
    floatingFilters: this.floatingFilters(),
    filterConditions: this.filterConditions(),
    dateFilterPresets: this.dateFilterPresets(),
    exportDefaults: this.exportDefaults(),
    showToolbar: this.showToolbar(),
    toolbarControls: this.toolbarControls(),
    theme: this.theme(),
    colorMode: this.colorMode(),
    locale: this.locale(),
    dir: this.dir(),
    classNames: this.classNames(),
    sidebar: this.sidebar(),
    initialConfig: this.initialConfig(),
    config: this.config(),
    storage: this.storage(),
    storageKey: this.storageKey(),
    configVersion: this.configVersion(),
    migrate: this.migrate(),
    views: this.builtInViews(),
    hotkeys: this.hotkeys(),
    onCellContextMenu: this.onCellContextMenu(),
    getContextMenuItems: this.getContextMenuItems(),
    emptyState: this.emptyState(),
    loadingState: this.loadingState(),
    errorState: this.errorState(),
    toolbar: this.toolbar(),
    onCellEdit: this.onCellEdit(),
    onCellsEdit: this.onCellsEdit(),
    editMode: this.editMode(),
    renderDetail: this.detailTemplate(),
    hasDetail: this.hasDetail(),
    detailHeight: this.detailHeight(),
    detailExpandMode: this.detailExpandMode(),
    showGroupPanel: this.showGroupPanel(),
    groupPanelSize: this.groupPanelSize(),
    groupPanelHeight: this.groupPanelHeight(),
    showFooterTotals: this.showFooterTotals(),
    showSelectionSummary: this.showSelectionSummary(),
    fetchGroups: this.fetchGroups(),
    groupDefaultExpanded: this.groupDefaultExpanded(),
    treeData: this.treeData(),
    'aria-label': this.ariaLabel(),
    ...this.callbacks,
  }));

  // React's destructuring defaults.
  protected readonly selectionModeValue = computed(() => this.selectionMode() ?? 'none');
  protected readonly checkboxSelectionValue = computed(() => this.checkboxSelection() ?? this.selectionModeValue() === 'multiple');
  private readonly overscanValue = computed(() => this.overscan() ?? 8);
  private readonly columnOverscanValue = computed(() => this.columnOverscan() ?? 2);
  protected readonly loadMoreThresholdValue = computed(() => this.loadMoreThreshold() ?? 10);
  private readonly floatingFiltersValue = computed(() => this.floatingFilters() ?? false);
  private readonly copyHeadersValue = computed(() => this.copyHeaders() ?? false);
  protected readonly classNamesValue = computed(() => this.classNames() ?? {});
  protected readonly heightValue = computed(() => this.height() ?? 480);
  protected readonly widthValue = computed(() => this.width() ?? '100%');
  private readonly isRtl = computed(() => this.dir() === 'rtl');
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /* ------------------------------ grid model ----------------------------- */

  private readonly systemColumns = computed(() => {
    const cols: GridColumnDef<TData>[] = [];
    if (this.rowDrag()) cols.push(createDragColumn<TData>());
    if (this.checkboxSelectionValue() && this.selectionModeValue() !== 'none') cols.push(createSelectionColumn<TData>());
    if (this.detailTemplate() && !this.treeData()) cols.push(createExpandColumn<TData>());
    return cols;
  });

  private readonly injector = inject(Injector);
  private gridInstance: DataGridInstance<TData> | undefined;
  /**
   * The headless grid. Angular: created on first use (at the latest in `ngOnInit`), because `injectDataGrid` reads its
   * options when it is created and inputs aren't set while the component is constructed.
   */
  protected get grid(): DataGridInstance<TData> {
    this.gridInstance ??= untracked(() =>
      runInInjectionContext(this.injector, () =>
        injectDataGrid<TData>(() => ({ ...this.props(), initialConfig: this.startingConfig(), selectionMode: this.selectionModeValue(), systemColumns: this.systemColumns() })),
      ),
    );
    return this.gridInstance;
  }

  ngOnInit(): void {
    void this.grid;
  }

  /* -------------------------------- theme -------------------------------- */

  private readonly themeCtx = injectThemeContext();
  /** The provider's density is what a grid starts with; its own `initialConfig`, a saved layout and the user come first. */
  private readonly startingConfig = computed(() => {
    const { density } = this.themeCtx();
    return density ? { density, ...this.initialConfig() } : this.initialConfig();
  });
  protected readonly resolvedTheme = computed(() => resolveTheme(this.theme() ?? this.themeCtx().theme, defaultTheme));
  protected readonly resolvedColorMode = computed(() => this.colorMode() ?? this.themeCtx().colorMode ?? 'light');
  protected readonly density = computed(() => this.grid.config.density);
  private readonly cssVars = computed(() => themeToCssVars(this.resolvedTheme(), this.resolvedColorMode(), this.density()));
  protected readonly rowHeightValue = computed(() => this.rowHeight() ?? this.resolvedTheme().density[this.density()].rowHeight);
  private readonly headerHeight = computed(() => this.resolvedTheme().density[this.density()].headerHeight);
  protected readonly rootStyle = computed(() => {
    // border-box: the root has a border, and an app without a CSS reset would make '100%' overflow by 2px.
    return { ...this.cssVars(), height: rootSize(this.heightValue()), width: rootSize(this.widthValue()), 'box-sizing': 'border-box' };
  });
  protected readonly hostSize = hostSize;

  /* -------------------------------- layout ------------------------------- */

  private readonly rootRef = viewChild<ElementRef<HTMLDivElement>>('root');
  private readonly scrollRef = viewChild<ElementRef<HTMLDivElement>>('scroll');
  private readonly portalRef = viewChild<ElementRef<HTMLDivElement>>('portal');
  private readonly rootEl = computed(() => this.rootRef()?.nativeElement);
  private readonly scrollEl = computed(() => this.scrollRef()?.nativeElement);

  private readonly start = computed(() => this.grid.table.getStartVisibleLeafColumns());
  private readonly center = computed(() => this.grid.table.getCenterVisibleLeafColumns());
  private readonly end = computed(() => this.grid.table.getEndVisibleLeafColumns());
  private readonly startWidth = computed(() => sumSizes(this.start()));
  private readonly centerWidth = computed(() => sumSizes(this.center()));
  private readonly endWidth = computed(() => sumSizes(this.end()));
  private readonly centerSizes = computed(() => this.center().map((c) => c.getSize()));

  protected readonly headerRowCount = computed(() => this.grid.table.getHeaderGroups().length + (this.floatingFiltersValue() ? 1 : 0));
  private readonly loadingMore = computed(() => {
    const { data, rows } = this.grid;
    return data.isServer && data.hasNextPage && rows.length > 0 && data.isFetching;
  });
  private readonly rowCount = computed(() => this.grid.rows.length + (this.loadingMore() ? LOADING_MORE_ROWS : 0));

  protected readonly pinnedTopCount = computed(() => this.pinnedTopRows()?.length ?? 0);
  protected readonly pinnedBottomCount = computed(() => this.pinnedBottomRows()?.length ?? 0);
  private readonly stacks = injectStickyStacks(
    () => this.scrollEl(),
    () => [this.pinnedTopCount(), this.pinnedBottomCount(), !!this.showFooterTotals(), this.headerRowCount()],
  );
  private readonly dynamicRowHeightValue = computed(() => !!this.dynamicRowHeight() || !!this.detailTemplate());

  private readonly virtualizers = injectGridVirtualizer(() => {
    const rows = this.grid.rows;
    return {
      scrollElement: this.scrollEl(),
      rowCount: this.rowCount(),
      rowHeight: this.rowHeightValue(),
      getRowKey: (i: number) => rows[i]?.id ?? `__skeleton_${i}`,
      dynamicRowHeight: this.dynamicRowHeightValue(),
      overscan: this.overscanValue(),
      centerColumnSizes: this.centerSizes(),
      startPinnedWidth: this.startWidth(),
      endPinnedWidth: this.endWidth(),
      columnOverscan: this.columnOverscanValue(),
      isRtl: this.isRtl(),
      headerHeight: this.headerHeight() * this.headerRowCount(),
      // Row offsets start below the top stack, so a row aligned to the bottom must
      // clear both stacks: the top one pushes it down, the bottom one covers it.
      footerHeight: this.stacks().top + this.stacks().bottom,
    };
  });
  private readonly rowVirtualizer = this.virtualizers.rowVirtualizer;
  private readonly columnVirtualizer = this.virtualizers.columnVirtualizer;

  protected readonly layout = computed<ColumnLayout<TData>>(() => {
    const virtualColumns = this.columnVirtualizer.getVirtualItems();
    const start = this.start();
    const center = this.center();
    const end = this.end();
    const startWidth = this.startWidth();
    const centerWidth = this.centerWidth();
    const endWidth = this.endWidth();
    const first = virtualColumns[0]?.index ?? 0;
    const last = virtualColumns[virtualColumns.length - 1]?.index ?? center.length - 1;
    const visibleCenter = center.slice(first, last + 1);
    let offset = 0;
    for (let i = 0; i < first; i++) offset += center[i]?.getSize() ?? 0;
    const displayColumns = [...start, ...center, ...end];
    return {
      start,
      center,
      end,
      startWidth,
      centerWidth,
      endWidth,
      totalWidth: startWidth + centerWidth + endWidth,
      visibleCenter,
      centerOffset: offset,
      centerRange: [offset, offset + sumSizes(visibleCenter)],
      displayColumns,
      ariaColIndex: new Map(displayColumns.map((c, i) => [c.id, i + 1])),
    };
  });

  /* --------------------------- keyboard & focus -------------------------- */

  private keyboardNav = false;
  protected readonly focusedKey = computed(() => {
    const focused = this.grid.table.getFocusedCell();
    return focused ? `${focused.row.id}::${focused.column.id}` : null;
  });
  private readonly navColumns = computed(() => this.layout().displayColumns.filter((c) => !isSystemColumn(c.id)));

  /** Moves focus to a cell and puts DOM focus on it, even when it is already the focused cell. */
  /** Focuses a cell. When its row is gone by then (filtered out by the edit), the row now at `fallbackIndex` gets it. */
  /** The next or previous editable cell in display order, wrapping across rows; null at the grid's ends. */
  private nextEditable(rowId: string, columnId: string, dir: 1 | -1, sameRow: boolean): { rowId: string; columnId: string } | null {
    const rows = this.grid.rows;
    const navColumns = untracked(this.navColumns);
    const editing = this.grid.editing as EditingInternal<TData>;
    let r = rows.findIndex((x) => x.id === rowId);
    let c = navColumns.findIndex((x) => x.id === columnId);
    if (r < 0 || c < 0) return null;
    for (let guard = 0; guard < rows.length * navColumns.length; guard++) {
      c += dir;
      if (c < 0 || c >= navColumns.length) {
        if (sameRow) return null;
        r += dir;
        if (r < 0 || r >= rows.length) return null;
        c = dir > 0 ? 0 : navColumns.length - 1;
      }
      const row = rows[r];
      const col = navColumns[c];
      if (row && col && editing.isEditable(row, col.id) && editing.editorOf(col.id) !== 'checkbox') return { rowId: row.id, columnId: col.id };
    }
    return null;
  }

  private afterCommit(move: EditMove, from: { rowId: string; columnId: string }): void {
    untracked(() => {
      const rows = this.grid.rows;
      if (move === 'none') {
        // Closed from code (stopEditing) while the editor had focus: keep the user's place. A blur to elsewhere
        // leaves focus where the user put it.
        if (this.scrollEl()?.contains(document.activeElement)) {
          this.focusCell(from.rowId, from.columnId, Math.max(0, rows.findIndex((x) => x.id === from.rowId)));
        }
        return;
      }
      if (move === 'down' || move === 'up') {
        const i = rows.findIndex((x) => x.id === from.rowId);
        const target = rows[i + (move === 'down' ? 1 : -1)];
        this.focusCell(target && !isServerNode(target.original) ? target.id : from.rowId, from.columnId);
        return;
      }
      const next = this.nextEditable(from.rowId, from.columnId, move === 'next' ? 1 : -1, false);
      if (!next) {
        this.focusCell(from.rowId, from.columnId);
        return;
      }
      this.keyboardNav = true;
      this.grid.table.setFocusedCell(next.rowId, next.columnId);
      this.grid.editing.start(next.rowId, next.columnId);
    });
  }

  private fillDown(): void {
    const editing = this.grid.editing as EditingInternal<TData>;
    const filled = editing.fillDown();
    const c = filled && editing.getRangeContext();
    const first = c && filled && c.rows[filled.minRowIndex];
    const last = c && filled && c.rows[filled.maxRowIndex];
    const firstColumn = c && filled && c.columnIds[filled.minColumnIndex];
    const lastColumn = c && filled && c.columnIds[filled.maxColumnIndex];
    if (first && last && firstColumn && lastColumn) {
      this.grid.table.selectCellRange({ anchorRowId: first.id, anchorColumnId: firstColumn, focusRowId: last.id, focusColumnId: lastColumn });
    }
  }

  private moveRowEditor(rowId: string, columnId: string, move: 'next' | 'previous'): void {
    untracked(() => {
      const next = this.nextEditable(rowId, columnId, move === 'next' ? 1 : -1, true);
      if (!next) return;
      this.grid.table.setFocusedCell(next.rowId, next.columnId);
      this.grid.editing.start(next.rowId, next.columnId);
    });
  }

  private typeToEdit(e: KeyboardEvent, el: HTMLElement): void {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const editing = this.grid.editing as EditingInternal<TData>;
    // Only keys aimed at the grid or a cell: an open editor, detail panels and header controls keep theirs.
    if (!isGridTarget(e.target, el)) return;
    if (editing.active) {
      if (this.isTypeAhead(e, el, editing)) {
        const { rowId, columnId } = editing.active;
        e.preventDefault();
        e.stopPropagation();
        editing.setDraft(rowId, columnId, `${String(editing.getDraft(rowId, columnId) ?? '')}${e.key}`);
      }
      return;
    }
    if (e.key === ' ') return;
    const f = this.grid.table.getFocusedCell();
    if (!f || !editing.isEditable(f.row, f.column.id)) return;
    const editor = editing.editorOf(f.column.id);
    if (editor === 'checkbox') return;
    e.preventDefault();
    e.stopPropagation();
    editing.start(f.row.id, f.column.id, editor === 'select' ? undefined : e.key);
  }

  /**
   * A key typed after the character that opened a text editor, before that editor rendered (React renders it within
   * the same keydown): fast typing or a barcode scanner. It belongs at the end of the draft. Editors opened another way,
   * custom and non-text editors, and keys on any other cell are left alone.
   */
  private isTypeAhead(e: KeyboardEvent, el: HTMLElement, editing: EditingInternal<TData>): boolean {
    const active = editing.active;
    if (!active || editing.initialText === undefined) return false;
    const editor = editing.editorOf(active.columnId);
    if (editor !== 'text' && editor !== 'number' && editor !== 'date') return false;
    if (el.querySelector('.dg-editor-wrap')) return false;
    const cell = (e.target as Element | null)?.closest?.('[role="gridcell"]');
    const rowId = cell?.closest('[data-row-id]')?.getAttribute('data-row-id');
    return cell?.getAttribute('data-col-id') === active.columnId && rowId === active.rowId;
  }

  private focusCell(rowId: string, columnId: string, fallbackIndex?: number): void {
    const table = this.grid.table;
    this.keyboardNav = true;
    table.setFocusedCell(rowId, columnId);
    requestAnimationFrame(() => {
      // An editor opened since (Tab, double-click): it keeps focus.
      if (this.grid.editing.active) return;
      let id = rowId;
      const latest = this.grid.rows;
      if (fallbackIndex !== undefined && latest.length && !latest.some((r) => r.id === rowId)) {
        id = (latest[Math.min(fallbackIndex, latest.length - 1)] as (typeof latest)[number]).id;
        table.setFocusedCell(id, columnId);
      }
      const el = ownElement(this.scrollEl(), `[data-row-id="${CSS.escape(id)}"] [role="gridcell"][data-col-id="${CSS.escape(columnId)}"]`);
      el?.focus({ preventScroll: true });
    });
  }

  protected onScrollFocus(e: FocusEvent): void {
    if (e.target === e.currentTarget && !this.grid.table.getFocusedCell()) {
      const r = this.grid.rows[0];
      const c = this.navColumns()[0];
      if (r && c) {
        this.keyboardNav = true;
        this.grid.table.setFocusedCell(r.id, c.id);
      }
    }
  }

  /**
   * Data rows in display order: a collapsed group stands for every row inside it, and group rows
   * and server placeholder rows are left out (they aren't data).
   */
  private dataRowsInOrder(): GridRow<TData>[] {
    return this.grid.table.getRowModel().rows.flatMap((r) => {
      if (isServerNode(r.original)) return [];
      if (!this.grid.isGroupRow(r)) return [r];
      if (r.getIsExpanded()) return [];
      return r.getLeafRows().filter((l) => !l.getIsGrouped() && !isServerNode(l.original));
    });
  }

  /* ------------------------------ clipboard ------------------------------ */

  private async copyRange(withHeaders: boolean = untracked(this.copyHeadersValue)): Promise<string> {
    const { table, grid } = { table: this.grid.table, grid: this.grid };
    const bounds = mergeBounds(table.getCellSelectionBounds());
    const indexes = table.getCellSelectionColumnIndexes();
    const byIndex: string[] = [];
    for (const [id, i] of Object.entries(indexes)) byIndex[i] = id;
    const modelRows = table.getRowModel().rows;
    let text = '';
    if (bounds && table.getSelectedCellCount() > 1) {
      const cols: number[] = [];
      for (let c = bounds.minColumnIndex; c <= bounds.maxColumnIndex; c++) {
        const id = byIndex[c];
        if (id && !isSystemColumn(id)) cols.push(c);
      }
      const matrix = rangeToMatrix(
        { ...bounds, minColumnIndex: 0, maxColumnIndex: cols.length - 1 },
        (r, ci) => {
          const row = modelRows[r];
          const id = byIndex[cols[ci] as number] as string;
          return row ? getCopyValue(row.getValue(id), row.original, grid.getColumnInfo(id)?.meta) : '';
        },
        withHeaders ? (ci) => grid.getLabel(byIndex[cols[ci] as number] as string) : undefined,
      );
      text = toTsv(matrix);
    } else {
      const selected = this.dataRowsInOrder().filter((r) => grid.selection.isSelected(r.id));
      const source = selected;
      if (source.length) {
        const cols = untracked(this.navColumns).filter((c) => c.columnDef.meta?.exportable !== false);
        const matrix: unknown[][] = source.map((row) => cols.map((c) => getCopyValue(row.getValue(c.id), row.original, c.columnDef.meta)));
        if (withHeaders) matrix.unshift(cols.map((c) => grid.getLabel(c.id)));
        text = toTsv(matrix);
      } else {
        const f = table.getFocusedCell();
        if (f) text = toTsv([[getCopyValue(f.getValue(), f.row.original, f.column.columnDef.meta)]]);
      }
    }
    if (text) await writeClipboard(text);
    return text;
  }

  /* -------------------------------- export ------------------------------- */

  private readonly exportProgress = signal<{ loaded: number; total?: number } | null>(null);
  private readonly exportMenuOpen = signal(false);
  protected readonly cellMenu = signal<CellMenuTarget | null>(null);
  private exportAbort: AbortController | null = null;

  private async exportFile(given: ExportOptions): Promise<void> {
    const grid = this.grid;
    const data = grid.data;
    const props = untracked(this.props);
    const config = grid.config;
    const options = mergeExportOptions(given, props.exportDefaults);
    const scope = options.scope ?? (data.isServer ? 'loaded' : 'all');
    const cols = pickExportColumns(untracked(this.navColumns), grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id)), options.columns);
    const leaves = cols.map((c) => {
      const node = grid.columnIndex.get(c.id);
      const path: { id: string; label: string }[] = [];
      let cur = node;
      while (cur) {
        path.unshift({ id: cur.id, label: grid.getLabel(cur.id) });
        cur = cur.parentId ? grid.columnIndex.get(cur.parentId) : undefined;
      }
      return { id: c.id, path };
    });
    const valueOf = (original: TData, index: number, col: GridColumn<TData>) =>
      getExportValue(col.accessorFn ? col.accessorFn(original, index) : undefined, original, col.columnDef.meta);

    let originals: TData[];
    // "Select all" across pages: the selected rows include ones that are not loaded. A group's or a tree's are not fetched:
    // the selection can't tell which of them were unticked with their group or parent.
    const selection = grid.selection.state;
    const allSelected = scope === 'selected' && selection.mode === 'all';
    const fetchSelected = allSelected && !grid.serverGroups && !grid.tree;
    if ((scope === 'all' || fetchSelected) && data.isServer && props.fetchAllForExport) {
      const controller = new AbortController();
      this.exportAbort = controller;
      this.exportProgress.set({ loaded: 0 });
      try {
        originals = await props.fetchAllForExport({
          sorting: config.sorting,
          columnFilters: config.columnFilters,
          globalFilter: config.globalFilter ?? '',
          signal: controller.signal,
          onProgress: (loaded, total) => this.exportProgress.set(total === undefined ? { loaded } : { loaded, total }),
        });
      } finally {
        this.exportProgress.set(null);
        this.exportAbort = null;
      }
      if (controller.signal.aborted) return;
      if (allSelected) originals = filterSelected(originals, selection, props.getRowId);
    } else if (grid.serverGroups) {
      // Server grouping: loaded rows, whether their group is open or not.
      originals = scope === 'selected' ? grid.selection.selectedRows() : grid.serverGroups.loadedRows();
    } else if (scope === 'selected') {
      originals = this.dataRowsInOrder().filter((r) => grid.selection.isSelected(r.id)).map((r) => r.original);
    } else {
      originals = this.dataRowsInOrder().map((r) => r.original);
    }
    const selectable = props.isRowSelectable;
    if (allSelected && selectable) originals = originals.filter((o) => selectable(o));

    const exportTable: ExportTable = {
      headerRows: buildExportHeaderRows(leaves),
      columns: cols.map((c) => ({ id: c.id, label: grid.getLabel(c.id), width: c.getSize() })),
      rows: originals.map((o, i) => cols.map((c) => valueOf(o, i, c))),
    };
    const fileName = options.fileName ?? 'export';
    const includeHeaders = options.includeHeaders ?? true;
    if (options.format === 'xlsx') {
      const { exportExcel } = await import('@gridwise/core/export-excel');
      await exportExcel(exportTable, fileName, includeHeaders, options.sheetName);
    } else {
      exportCsv(exportTable, fileName, includeHeaders, { delimiter: options.csvDelimiter, decimal: options.csvDecimal });
    }
    props.onExport?.({ ...options, scope });
  }

  /* ------------------------------- autosize ------------------------------ */

  private autosize(columnIds?: string[]): void {
    const root = this.scrollEl();
    if (!root) return;
    const table = this.grid.table;
    const theme = untracked(this.resolvedTheme);
    const density = untracked(this.density);
    const ids = columnIds ?? untracked(this.navColumns).map((c) => c.id);
    const sizes: Record<string, number> = {};
    for (const id of ids) {
      const col = table.getColumn(id);
      if (!col || isSystemColumn(id) || col.columnDef.meta?.resizable === false) continue;
      const selector = `[data-col-id="${CSS.escape(id)}"]`;
      let max = 0;
      root.querySelectorAll<HTMLElement>(`.dg-cell${selector} > .dg-cell-content`).forEach((el) => {
        max = Math.max(max, el.scrollWidth);
      });
      const header = root.querySelector<HTMLElement>(`[role="columnheader"]${selector}`);
      if (header) {
        const label = header.firstElementChild?.nextElementSibling ?? header.firstElementChild;
        max = Math.max(max, (label as HTMLElement | null)?.scrollWidth ?? 0, 0) + 48;
      }
      const padding = theme.density[density].cellPaddingX * 2 + 4;
      const min = col.columnDef.minSize ?? 48;
      const maxSize = col.columnDef.maxSize ?? 1000;
      sizes[id] = Math.round(Math.min(maxSize, Math.max(min, max + padding)));
    }
    if (Object.keys(sizes).length) this.grid.actions.setColumnSizes(sizes);
  }

  /* ---------------------------- size to fit ----------------------------- */

  // `record` adds an undo step (menu, ref); automatic fits (`fitColumns`) don't.
  private fitToWidth(record: boolean): void {
    const table = this.grid.table;
    const el = this.scrollEl();
    const width = el ? innerWidth(el) : 0;
    if (!width) return;
    let available = width;
    const fit: { id: string; size: number; minSize?: number; maxSize?: number }[] = [];
    for (const col of table.getVisibleLeafColumns()) {
      const meta = col.columnDef.meta;
      if (isSystemColumn(col.id) || meta?.fit === false || meta?.resizable === false) available -= col.getSize();
      else fit.push({ id: col.id, size: col.getSize(), minSize: col.columnDef.minSize, maxSize: col.columnDef.maxSize });
    }
    const changed: Record<string, number> = {};
    for (const [id, size] of Object.entries(fitWidths(fit, available))) {
      if (size !== table.getColumn(id)?.getSize()) changed[id] = size;
    }
    const columnIds = Object.keys(changed);
    if (!columnIds.length) return;
    if (record) this.grid.actions.setColumnSizes(changed);
    else {
      this.grid.configApi.update((c) => ({ ...c, columnSizing: { ...c.columnSizing, ...changed } }), { type: 'resize', columnIds }, { history: false });
    }
  }

  private readonly visibleLeafKey = computed(() =>
    this.grid.table
      .getVisibleLeafColumns()
      .map((c) => c.id)
      .join('\u0000'),
  );

  /* -------------------------------- hotkeys ------------------------------ */

  protected readonly shortcutsOpen = signal(false);
  private readonly filterOpenFor = signal<string | null>(null);
  private readonly format = injectFormatForDisplay();
  private readonly bindings = computed(() => resolveHotkeys(this.hotkeys()));
  private formatHotkey(action: string): string | undefined {
    const k = untracked(this.bindings)[action as keyof ReturnType<typeof resolveHotkeys>];
    return k && untracked(this.hotkeys)?.enabled !== false ? this.format(k as Parameters<typeof this.format>[0]) : undefined;
  }
  private readonly searchEl = signal<HTMLInputElement | undefined>(undefined);

  private navigate(key: NavigationKey, extend: boolean): void {
    const { table } = this.grid;
    const grid = this.grid;
    const editing = grid.editing as EditingInternal<TData>;
    const rows = grid.rows;
    const navColumns = untracked(this.navColumns);
    this.keyboardNav = true;
    const swap = (d: 'left' | 'right') => (untracked(this.isRtl) ? (d === 'left' ? 'right' : 'left') : d);
    const focusedNow = table.getFocusedCell();
    if (key === 'activate' || key === 'edit' || key === 'editEmpty' || key === 'escape') {
      if (!focusedNow) return;
      // F2 on a header renames its column (HeaderCell), so it must not edit the cell focused before.
      if (key === 'edit' && this.columnRenaming() && document.activeElement?.closest('[role="columnheader"]')) return;
      const { row, column } = focusedNow;
      if (key === 'activate' && grid.isGroupRow(row)) {
        toggleGroupRow(row);
        return;
      }
      if (key === 'escape') {
        editing.clearError(row.id, column.id);
        return;
      }
      // Backspace with a multi-cell range clears it (Macs have no Delete key).
      if (key === 'editEmpty' && table.getSelectedCellCount() > 1) {
        editing.clear();
        return;
      }
      if (!editing.isEditable(row, column.id)) return;
      if (editing.editorOf(column.id) === 'checkbox') {
        if (key === 'activate') editing.toggle(row.id, column.id);
        return;
      }
      editing.start(row.id, column.id, key === 'editEmpty' ? '' : undefined);
      return;
    }
    // Grouped rows: on a group row (any column) → expands and ← collapses or goes to the parent group;
    // ← on a data row's first column focuses its group row.
    if (grid.grouped && !extend && focusedNow && (key === 'left' || key === 'right')) {
      const row = focusedNow.row;
      const forward = key === 'right';
      const parent = row.getParentRow();
      if (grid.isGroupRow(row)) {
        if (forward !== row.getIsExpanded()) {
          toggleGroupRow(row, forward);
          return;
        }
        if (!forward && parent) {
          table.setFocusedCell(parent.id, focusedNow.column.id);
          return;
        }
        if (!forward) return;
      } else if (!forward && parent && grid.isGroupRow(parent) && focusedNow.column.id === navColumns[0]?.id) {
        table.setFocusedCell(parent.id, focusedNow.column.id);
        return;
      }
    }
    if (key === 'up' || key === 'down' || key === 'left' || key === 'right') {
      const dir = key === 'left' || key === 'right' ? swap(key) : key;
      // Tree data: on the tree column, → expands and ← collapses (or goes to the parent).
      const focused = table.getFocusedCell();
      if (!extend && focused && focused.column.id === TREE_COLUMN_ID && (key === 'left' || key === 'right')) {
        const row = focused.row;
        const forward = key === 'right';
        if (forward && row.getCanExpand() && !row.getIsExpanded()) {
          row.toggleExpanded(true);
          return;
        }
        if (!forward && row.getCanExpand() && row.getIsExpanded()) {
          row.toggleExpanded(false);
          return;
        }
        const parent = row.getParentRow();
        if (!forward && parent) {
          table.setFocusedCell(parent.id, TREE_COLUMN_ID);
          return;
        }
      }
      if (!table.getFocusedCell()) {
        const r = rows[0];
        const c = navColumns[0];
        if (r && c) table.setFocusedCell(r.id, c.id);
        return;
      }
      if (extend) table.extendCellSelection(dir);
      else table.moveCellSelection(dir);
      return;
    }
    const cur = table.getFocusedCell();
    const rowIndex = cur ? rows.findIndex((r) => r.id === cur.row.id) : 0;
    const colId = cur?.column.id ?? navColumns[0]?.id;
    const page = Math.max(1, Math.floor((this.scrollEl()?.clientHeight ?? 400) / untracked(this.rowHeightValue)) - untracked(this.headerRowCount));
    let r = rowIndex;
    let c = colId;
    if (key === 'home') c = navColumns[0]?.id;
    else if (key === 'end') c = navColumns[navColumns.length - 1]?.id;
    else if (key === 'pageUp') r = Math.max(0, rowIndex - page);
    else if (key === 'pageDown') r = Math.min(rows.length - 1, rowIndex + page);
    else if (key === 'gridStart') {
      r = 0;
      c = navColumns[0]?.id;
    } else if (key === 'gridEnd') {
      r = rows.length - 1;
      c = navColumns[navColumns.length - 1]?.id;
    }
    const row = rows[r];
    if (row && c) table.setFocusedCell(row.id, c);
  }

  /** Column the keyboard is on: the focused header or the focused cell. */
  private getFocusedColumnId(): string | null {
    const active = document.activeElement as HTMLElement | null;
    const header = active?.closest<HTMLElement>('[role="columnheader"][data-col-id]');
    if (header && this.rootEl()?.contains(header)) return header.dataset['colId'] ?? null;
    return this.grid.table.getFocusedCell()?.column.id ?? null;
  }

  private alignFocused(align: 'left' | 'center' | 'right'): void {
    const id = this.getFocusedColumnId();
    if (!id) return;
    const isHeader = !!(document.activeElement as HTMLElement | null)?.closest('[role="columnheader"]');
    const isGroup = (this.grid.columnIndex.get(id)?.children.length ?? 0) > 0;
    this.grid.actions.setAlign(id, isHeader && isGroup ? 'header' : 'cell', align);
  }

  // Angular: React's useGridHotkeys call. Handlers are commands, so they run untracked.
  private readonly hotkeysRegistered = injectGridHotkeys(this.rootEl, this.scrollEl, () => this.hotkeys(), () => {
    const cmd =
      (fn: () => void) =>
      (): void =>
        untracked(fn);
    const editable = this.hasEditableColumns();
    return {
      navigate: (key, extend) => untracked(() => this.navigate(key, extend)),
      editable,
      actions: {
        copy: cmd(() => void this.copyRange()),
        ...(editable ? { clearCells: cmd(() => (this.grid.editing as EditingInternal<TData>).clear()) } : {}),
        ...(editable && this.fillHandle() ? { fillDown: cmd(() => this.fillDown()) } : {}),
        selectAll: cmd(() => this.grid.table.selectAllCells()),
        toggleRowSelection: cmd(() => {
          const editing = this.grid.editing as EditingInternal<TData>;
          const f = this.grid.table.getFocusedCell();
          if (!f) return;
          // Space on an editable checkbox cell flips the value instead.
          if (editing.isEditable(f.row, f.column.id) && editing.editorOf(f.column.id) === 'checkbox') {
            editing.toggle(f.row.id, f.column.id);
            return;
          }
          this.grid.selection.toggle(f.row.id, this.grid.rows.findIndex((r) => r.id === f.row.id));
        }),
        focusSearch: cmd(() => this.searchEl()?.focus()),
        openFilter: cmd(() => {
          const id = this.getFocusedColumnId();
          if (id) this.filterOpenFor.set(id);
        }),
        alignLeft: cmd(() => this.alignFocused('left')),
        alignCenter: cmd(() => this.alignFocused('center')),
        alignRight: cmd(() => this.alignFocused('right')),
        cyclePin: cmd(() => {
          const id = this.getFocusedColumnId();
          if (id) this.grid.actions.cyclePin(id);
        }),
        toggleSidebar: cmd(() => {
          if (this.sidebarEnabled()) this.grid.actions.toggleSidebar();
        }),
        undo: cmd(() => this.grid.history.undo()),
        redo: cmd(() => this.grid.history.redo()),
        export: cmd(() => this.exportMenuOpen.set(true)),
        help: cmd(() => this.shortcutsOpen.set(true)),
        toggleExpand: cmd(() => {
          const f = this.grid.table.getFocusedCell();
          if (!f) return;
          if (this.grid.isGroupRow(f.row)) toggleGroupRow(f.row);
          else if (this.treeData() && f.row.getCanExpand()) f.row.toggleExpanded();
          else if (this.detailTemplate()) {
            const props = this.props();
            setDetail(this.detailTable(), f.row, !f.row.getIsExpanded(), detailModeOf(props), detailToggleOf(props));
          }
        }),
      },
    };
  });

  /* ------------------------------- sidebar ------------------------------- */

  protected readonly sidebarTabs = computed(() => resolveSidebarTabs(this.sidebar()));
  // With every tab off there is nothing to show, so there is no sidebar or toggle.
  protected readonly sidebarEnabled = computed(() => (this.sidebar()?.enabled ?? true) && this.sidebarTabs().length > 0);
  // The panel shown lives here, not in the sidebar, so `openSidebar(tab)` can choose it (React's `chosenTab`).
  protected readonly chosenTab = linkedSignal<SidebarTab | undefined>(() => this.sidebar()?.defaultTab);
  // Where focus goes when a panel opened from outside (no button strip) closes: the control that opened it.
  private sidebarOpener: HTMLElement | null = null;
  protected readonly sidebarTab = computed<SidebarTab>(() => {
    const chosen = this.chosenTab();
    const tabs = this.sidebarTabs();
    return chosen && tabs.includes(chosen) ? chosen : (tabs[0] ?? 'columns');
  });
  protected readonly showSidebar = computed(() => this.sidebarEnabled() && !!this.grid.config.sidebarOpen);
  protected readonly sidebarLeft = computed(() => this.sidebar()?.position === 'left');
  protected readonly sidebarOptions = computed(() => this.sidebar() ?? {});
  protected readonly sidebarReturnFocus = () => (this.sidebarOpener?.isConnected ? this.sidebarOpener : (this.scrollEl() ?? null));

  /* ------------------------------ column drag ----------------------------- */

  protected readonly groupPanelShown = computed(() => !!this.showGroupPanel() && this.grid.groupingEnabled);

  /** React's onHeaderDrop: onto the group panel groups by the column where it lands among the chips, otherwise reorders. */
  protected readonly onHeaderDrop = (activeId: string, overId: string, dropRect?: DropRect | null): boolean =>
    untracked(() => {
      const { grid } = this;
      if (overId === GROUP_PANEL_ID) {
        const grouping = grid.config.grouping ?? [];
        const isLeaf = (grid.columnIndex.get(activeId)?.children.length ?? 0) === 0;
        if (!isLeaf || grouping.includes(activeId)) return false;
        // This grid's panel comes before any nested grid's in the DOM; its chips are the ones whose panel it is.
        const panel = this.rootEl()?.querySelector('[data-dg-group-panel]');
        const chips = [...(panel?.querySelectorAll('[data-dg-group-chip]:not(.cdk-drag-preview):not(.cdk-drag-placeholder)') ?? [])]
          .filter((c) => c.closest('[data-dg-group-panel]') === panel)
          .map((c) => c.getBoundingClientRect());
        const at = dropRect
          ? groupInsertIndex(chips, { x: dropRect.left + dropRect.width / 2, y: dropRect.top + dropRect.height / 2 }, this.isRtl())
          : grouping.length;
        grid.actions.setGrouping([...grouping.slice(0, at), activeId, ...grouping.slice(at)]);
        return true;
      }
      return grid.actions.moveColumn(activeId, overId);
    });

  /* ------------------------------ ref API -------------------------------- */
  // Angular: the component is the ref. Commands run untracked, so calling them from an effect doesn't subscribe it.

  getConfig(): GridConfig {
    return this.grid.config;
  }
  setConfig(config: Partial<GridConfig>): void {
    untracked(() => this.grid.configApi.setConfig(config, 'api'));
  }
  resetConfig(): void {
    untracked(() => this.grid.configApi.reset());
  }
  exportConfig(): string {
    return JSON.stringify(this.grid.config, null, 2);
  }
  importConfig(json: string): void {
    const parsed = parseConfig(json);
    if (parsed && typeof parsed === 'object') untracked(() => this.grid.configApi.setConfig(parsed as Record<string, never>, 'import'));
  }
  undo(): void {
    untracked(() => this.grid.history.undo());
  }
  redo(): void {
    untracked(() => this.grid.history.redo());
  }
  canUndo(): boolean {
    return (this.grid.editing as EditingInternal<TData>).canUndoNow();
  }
  canRedo(): boolean {
    return (this.grid.editing as EditingInternal<TData>).canRedoNow();
  }
  getSelectedRows(): TData[] {
    return this.grid.selection.selectedRows();
  }
  getSelectionState(): SelectionState {
    return this.grid.selection.state;
  }
  clearSelection(): void {
    untracked(() => this.grid.selection.clear());
  }
  selectAll(options?: { acrossPages?: boolean }): void {
    untracked(() => (options?.acrossPages ? this.grid.selection.selectAllAcrossPages() : this.grid.selection.setRows(this.grid.allRowIds, true)));
  }
  exportData(options: ExportOptions): Promise<void> {
    return untracked(() => this.exportFile(options));
  }
  copySelection(): Promise<string> {
    return untracked(() => this.copyRange());
  }
  autosizeColumns(columnIds?: string[]): void {
    untracked(() => this.autosize(columnIds));
  }
  sizeColumnsToFit(): void {
    untracked(() => this.fitToWidth(true));
  }
  setSearch(text: string): void {
    untracked(() => this.grid.actions.setGlobalFilter(text));
  }
  openSidebar(tab?: SidebarTab): void {
    untracked(() => {
      if (!this.sidebarEnabled()) return;
      this.sidebarOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (tab) this.chosenTab.set(tab);
      this.grid.actions.toggleSidebar(true);
    });
  }
  closeSidebar(): void {
    untracked(() => this.grid.actions.toggleSidebar(false));
  }
  openShortcuts(): void {
    this.shortcutsOpen.set(true);
  }
  setPagination(next: Partial<PaginationState>): void {
    untracked(() => this.grid.pagination?.setPagination(next));
  }
  scrollToRow(index: number): void {
    untracked(() => this.rowVirtualizer.scrollToIndex(index, { align: 'start' }));
  }
  refresh(): void {
    untracked(() => this.grid.data.refresh());
  }
  focus(): void {
    this.scrollEl()?.focus();
  }
  private detailTable(): DetailTable<TData> {
    return this.grid.table as unknown as DetailTable<TData>;
  }
  expandAll(): void {
    untracked(() => {
      const props = this.props();
      if (this.grid.tree) this.grid.tree.expandAll();
      else if (this.grid.grouped) this.grid.table.toggleAllRowsExpanded(true);
      else if (props.renderDetail) setAllDetails(this.detailTable(), true, detailModeOf(props), detailToggleOf(props));
    });
  }
  collapseAll(): void {
    untracked(() => {
      const props = this.props();
      if (this.grid.tree) this.grid.tree.collapseAll();
      else if (this.grid.grouped) this.grid.table.toggleAllRowsExpanded(false);
      else if (props.renderDetail) setAllDetails(this.detailTable(), false, detailModeOf(props), detailToggleOf(props));
    });
  }
  setDetailExpanded(rowId: string, expanded: boolean): void {
    untracked(() => {
      const props = this.props();
      const row = this.grid.table.getCoreRowModel().rowsById[rowId];
      if (row && props.renderDetail && !this.grid.tree) setDetail(this.detailTable(), row, expanded, detailModeOf(props), detailToggleOf(props));
    });
  }
  startEditing(rowId: string, columnId: string): void {
    untracked(() => {
      const editing = this.grid.editing as EditingInternal<TData>;
      const row = this.grid.table.getPrePaginatedRowModel().rowsById[rowId];
      if (!row || !editing.isEditable(row, columnId)) return;
      this.grid.table.setFocusedCell(rowId, columnId);
      editing.start(rowId, columnId);
    });
  }
  stopEditing(options?: { cancel?: boolean }): void {
    untracked(() => this.grid.editing.stop(options));
  }

  /**
   * The live views API (React's `ref.views`): its fields read the latest views, and its actions commit at once, so app
   * code that calls an action and then reads a field sees the change. The `views` input is `builtInViews`.
   */
  readonly views: ViewsApi = (() => {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    const now = (fn: (v: ViewsApi) => void) => untracked(() => fn(self.grid.views));
    return {
      get state() {
        return self.grid.views.state;
      },
      get activeView() {
        return self.grid.views.activeView;
      },
      get modified() {
        return self.grid.views.modified;
      },
      apply: (id) => now((v) => v.apply(id)),
      saveAsNew: (name) => now((v) => v.saveAsNew(name)),
      saveActive: () => now((v) => v.saveActive()),
      rename: (id, name) => now((v) => v.rename(id, name)),
      duplicate: (id) => now((v) => v.duplicate(id)),
      remove: (id) => now((v) => v.remove(id)),
      setDefault: (id) => now((v) => v.setDefault(id)),
      clearActive: () => now((v) => v.clearActive()),
    };
  })();

  /* -------------------------------- render ------------------------------- */

  protected readonly skeletonRows = Array.from({ length: 8 }, (_, i) => i);

  protected readonly isInitialLoading = computed(() => this.grid.data.status === 'loading' && this.grid.rows.length === 0);
  // Client rows are all here, so count the ones left by search and filters: there `totalCount` is every row.
  protected readonly dataRowCount = computed(() => {
    const grid = this.grid;
    return grid.pagination?.rowCount ?? (grid.tree || grid.serverGroups || !grid.data.isServer ? grid.rows.length : (grid.data.totalCount ?? grid.rows.length));
  });
  protected readonly isEmpty = computed(() => !this.isInitialLoading() && this.grid.rows.length === 0 && this.grid.data.status !== 'error');
  protected readonly hasEditableColumns = computed(() => (this.grid.editing as EditingInternal<TData>).hasEditableColumns);
  protected readonly showSelectAllAcrossPages = computed(() => {
    const { selection, rows, data } = this.grid;
    const loadedSelected = rows.length > 0 && rows.every((r) => selection.isSelected(r.id));
    const moreThanLoaded = data.hasNextPage || (data.totalCount !== undefined && data.totalCount > rows.length);
    return (
      selection.state.mode === 'some' && this.checkboxSelectionValue() && this.selectionModeValue() === 'multiple' && loadedSelected && moreThanLoaded
    );
  });
  protected readonly footerText = computed(() =>
    this.grid.pagination
      ? this.grid.locale.rowsCount(this.grid.pagination.rowCount ?? this.grid.rows.length, undefined)
      : footerCount(this.grid.tree, this.grid.rows.length, this.grid.data.totalCount, this.grid.locale),
  );

  private readonly announcerCmp = viewChild(Announcer);
  private readonly fill = injectFillHandle<TData>(() => ({
    table: this.grid.table,
    editing: this.grid.editing as EditingInternal<TData>,
    mode: this.fillHandle(),
  }));
  private readonly rowDragUi = injectRowDrag<TData>(() => {
    const grid = this.grid;
    const labelColumn = this.navColumns()[0];
    return {
      enabled: !!this.rowDrag(),
      // Sorted or grouped, the screen order isn't the data order: a drop position would mean nothing.
      disabled: grid.config.sorting.length > 0 || grid.grouped,
      tree: !!grid.tree,
      rows: grid.rows,
      isDroppable: (row) => !grid.isGroupRow(row) && !isServerNode(row.original) && !grid.tree?.model.fillers.has(row.original),
      scrollEl: this.scrollEl,
      rowVirtualizer: this.rowVirtualizer,
      onRowDrop: (event) => this.rowDrop.emit(event),
      canDropRow: this.canDropRow(),
      announce: (text) => (grid.editing as EditingInternal<TData>).announce(text),
      labelOf: (row) =>
        labelColumn ? formatValue(row.getValue(labelColumn.id), row.original, labelColumn.columnDef.meta, grid.locale.code) || row.id : row.id,
      locale: grid.locale,
      refocus: (rowId) =>
        requestAnimationFrame(() => {
          ownElement(this.scrollEl(), `[data-row-id="${CSS.escape(rowId)}"] [data-dg-drag-handle]`)?.focus();
        }),
    };
  });

  /** What the grid's parts read (React's context value). @internal */
  readonly ui: GridUiContextValue<TData> = (() => {
    // The getters below read the latest grid and inputs.
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    return {
      get grid() {
        return self.grid;
      },
      props: this.props,
      rootEl: this.rootEl,
      scrollEl: this.scrollEl,
      searchEl: this.searchEl,
      portal: computed(() => this.portalRef()?.nativeElement),
      layout: this.layout,
      rowVirtualizer: this.rowVirtualizer,
      columnVirtualizer: this.columnVirtualizer,
      dynamicRowHeight: this.dynamicRowHeightValue,
      headerRowCount: this.headerRowCount,
      classNames: this.classNamesValue,
      rowHeight: this.rowHeightValue,
      headerHeight: this.headerHeight,
      isRtl: this.isRtl,
      floatingFilters: this.floatingFiltersValue,
      filterOpenFor: this.filterOpenFor,
      autosize: (ids) => this.autosize(ids),
      sizeColumnsToFit: () => this.fitToWidth(true),
      focusCell: (rowId, columnId) => this.focusCell(rowId, columnId),
      moveRowEditor: (rowId, columnId, move) => this.moveRowEditor(rowId, columnId, move),
      exportData: (options) => this.exportFile(options),
      copyRange: (withHeaders) => this.copyRange(withHeaders),
      exportProgress: this.exportProgress,
      cancelExport: () => this.exportAbort?.abort(),
      exportMenuOpen: this.exportMenuOpen,
      openShortcuts: () => this.shortcutsOpen.set(true),
      formatHotkey: (action) => this.formatHotkey(action),
      get getFilterOptions() {
        return untracked(self.getFilterOptions);
      },
      get getContextMenuItems() {
        return untracked(self.getContextMenuItems);
      },
      onRenderError: (error, info) => this.renderError.emit({ error, info }),
      rowDrag: this.rowDragUi,
      fill: this.fill,
      openCellMenu: (target) => this.cellMenu.set(target),
    };
  })();

  constructor() {
    // React's `<Announcer ref={announcerRef} />`: the live region editing and row drag speak through.
    effect(() => {
      const announcer = this.announcerCmp();
      untracked(() => (this.grid.editing as EditingInternal<TData>).setAnnouncer(announcer ? (text) => announcer.announce(text) : null));
    });
    // After a commit closes an editor: move focus as Enter (down/up) or Tab (next/previous editable cell) would.
    effect((onCleanup) => {
      const editing = this.grid.editing as EditingInternal<TData>;
      untracked(() => editing.setMoveHandler((move, from) => this.afterCommit(move, from)));
      onCleanup(() => editing.setMoveHandler(null));
    });
    // Typing a printable character on an editable cell starts editing with it. Capture phase, so it runs before the
    // grid's shortcuts (a key bound to a shortcut still types into the cell).
    effect((onCleanup) => {
      const el = this.scrollEl();
      if (!el || !this.browser || !this.hasEditableColumns()) return;
      const onKeyDown = (e: KeyboardEvent) => untracked(() => this.typeToEdit(e, el));
      el.addEventListener('keydown', onKeyDown, true);
      onCleanup(() => el.removeEventListener('keydown', onKeyDown, true));
    });
    // The ContextMenu key and Shift+F10 open the cell menu on the focused cell, as a right-click would.
    effect((onCleanup) => {
      const el = this.scrollEl();
      if (!el || !this.browser || !this.cellContextMenu()) return;
      const onKeyDown = (e: KeyboardEvent) =>
        untracked(() => {
          if (!(e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) return;
          if (!isGridTarget(e.target, el) || this.grid.editing.active) return;
          const f = this.grid.table.getFocusedCell();
          const anchor = f
            ? ownElement(el, `[data-row-id="${CSS.escape(f.row.id)}"] [role="gridcell"][data-col-id="${CSS.escape(f.column.id)}"]`)
            : null;
          if (!f || !anchor) return;
          e.preventDefault();
          this.cellMenu.set({ rowId: f.row.id, columnId: f.column.id, anchor });
        });
      el.addEventListener('keydown', onKeyDown);
      onCleanup(() => el.removeEventListener('keydown', onKeyDown));
    });
    // Paste uses the browser's own paste event (Mod+V, Edit menu, context menu), so it needs no clipboard permission.
    // Its binding can only be turned off.
    const pasteBinding = () => this.hotkeys()?.bindings?.paste;
    injectWarnOnce(
      () => {
        const b = pasteBinding();
        return b !== undefined && b !== null && b !== 'Mod+V';
      },
      () => "[angular-gridwise] hotkeys.bindings.paste can only be null (paste off). Paste follows the browser's paste shortcut.",
    );
    effect((onCleanup) => {
      const el = this.scrollEl();
      const pasteEnabled = this.hotkeys()?.enabled !== false && pasteBinding() !== null;
      if (!el || !this.browser || !this.hasEditableColumns() || !pasteEnabled) return;
      const onPaste = (e: ClipboardEvent) =>
        untracked(() => {
          if (!isGridTarget(e.target, el) || this.grid.editing.active) return;
          const text = e.clipboardData?.getData('text/plain');
          if (!text) return;
          e.preventDefault();
          (this.grid.editing as EditingInternal<TData>).paste(text);
        });
      el.addEventListener('paste', onPaste);
      onCleanup(() => el.removeEventListener('paste', onPaste));
    });

    // Scroll a cell reached from the keyboard into view and give it DOM focus.
    effect((onCleanup) => {
      this.focusedKey();
      untracked(() => {
        const focused = this.grid.table.getFocusedCell();
        if (!focused || !this.keyboardNav || !this.browser) return;
        this.keyboardNav = false;
        const rowIndex = this.grid.rows.findIndex((r) => r.id === focused.row.id);
        if (rowIndex >= 0) this.rowVirtualizer.scrollToIndex(rowIndex, { align: 'auto' });
        const centerIndex = this.center().findIndex((c) => c.id === focused.column.id);
        if (centerIndex >= 0) this.columnVirtualizer.scrollToIndex(centerIndex, { align: 'auto' });
        const id = requestAnimationFrame(() => {
          // An open editor keeps focus; the cell gets it back when the editor closes.
          if (this.grid.editing.active) return;
          const el = ownElement(this.scrollEl(), `[data-row-id="${CSS.escape(focused.row.id)}"] [data-col-id="${CSS.escape(focused.column.id)}"]`);
          el?.focus({ preventScroll: true });
        });
        onCleanup(() => cancelAnimationFrame(id));
      });
    });

    // A new page: start at its top, and keep keyboard focus on a row that is on screen. Angular: a component effect runs
    // before its view refreshes, so the focused row is still in the DOM here (React reads it during render).
    let lastPageKey = '';
    effect(() => {
      const p = this.grid.pagination;
      const pageKey = p ? `${p.pageIndex}:${p.pageSize}` : '';
      untracked(() => {
        if (lastPageKey === pageKey) return;
        const first = lastPageKey === '' && !!p;
        lastPageKey = pageKey;
        const scroll = this.scrollEl();
        if (first || !scroll || !this.browser) return;
        const gridHadFocus = scroll.contains(document.activeElement);
        scroll.scrollTop = 0;
        const cell = this.grid.table.getFocusedCell();
        const row = this.grid.rows[0];
        if (cell && row && gridHadFocus) this.focusCell(row.id, cell.column.id, 0);
      });
    });

    // Fit once the stored layout is read, then again when the grid's width or the visible columns change.
    // The template keeps the vertical scrollbar's room while `fitColumns` is on (`scrollbar-gutter`): when rows and columns
    // both only just overflow, each scrollbar would make the other appear and disappear, and refit the columns every frame.
    effect((onCleanup) => {
      const el = this.scrollEl();
      const fitColumns = !!this.fitColumns();
      const hydrated = this.grid.configApi.hydrated;
      this.visibleLeafKey();
      if (!fitColumns || !hydrated || !el || !this.browser) return;
      untracked(() => this.fitToWidth(false));
      let last = innerWidth(el);
      const observer = new ResizeObserver(() => {
        const width = innerWidth(el);
        if (width === last) return;
        last = width;
        this.fitToWidth(false);
      });
      observer.observe(el);
      onCleanup(() => observer.disconnect());
    });

    // Apply the default view once the stored layout is read.
    let defaultApplied = false;
    effect(() => {
      if (defaultApplied || !this.grid.configApi.hydrated) return;
      const { defaultViewId, activeViewId } = this.grid.views.state;
      if (defaultViewId && !activeViewId) {
        defaultApplied = true;
        untracked(() => this.grid.views.apply(defaultViewId));
      }
    });
  }
}
