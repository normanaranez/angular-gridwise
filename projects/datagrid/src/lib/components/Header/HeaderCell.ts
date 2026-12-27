import { ChangeDetectionStrategy, Component, computed, DestroyRef, type ElementRef, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FlexRender, type RowData } from '@tanstack/angular-table';
import type { GridHeader } from '../../types';
import { injectGridUi } from '../GridContext';
import { ResizeHandle } from '../../features/resize/ResizeHandle';
import { SortIndicator } from '../../features/sort/SortIndicator';
import { Icon } from '../Icons';
import { HeaderMenu } from './HeaderMenu';
import { RenameInput } from './RenameInput';
import { Popover } from '../Menu/Popover';
import { ColumnDndContext } from '../../features/dnd/HeaderDndContext';
import { getLeafIds, type ColumnNode } from '@gridwise/core';
import { ColumnFilter } from '../../features/filter/ColumnFilter';
import { isRenamable, isSystemColumn } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

/**
 * A header cell. Angular: column drag and drop comes later in Phase 4b.
 */
@Component({
  selector: '[gw-header-cell]',
  imports: [FlexRender, ResizeHandle, SortIndicator, Icon, HeaderMenu, RenameInput, Popover, ColumnFilter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'columnheader',
    tabindex: '0',
    '[attr.aria-colindex]': 'ariaColIndex()',
    '[attr.aria-colspan]': 'isGroup() ? header().colSpan : null',
    '[attr.aria-sort]': 'ariaSort()',
    '[attr.data-col-id]': 'id()',
    '[attr.data-header-group]': 'isGroup() || null',
    '(click)': 'onClick($event)',
    '(keydown)': 'onKeyDown($event)',
    '(focusout)': 'onFocusOut($event)',
    '(contextmenu)': 'onContextMenu($event)',
    '[class]': 'cls()',
    // Spanning rows: grow upwards over the placeholders above (painted on top of them, as `relative` comes later).
    '[style.height.px]': 'rowSpan() > 1 ? ui.headerHeight() * rowSpan() : null',
    '[style.margin-top.px]': 'rowSpan() > 1 ? -ui.headerHeight() * (rowSpan() - 1) : null',
    '[style.width.px]': 'header().getSize()',
    '[style.opacity]': 'keyboardDragging() ? 0.5 : 1',
    // dnd-kit's draggable attributes (React spreads them on every header but the system columns').
    '[attr.aria-roledescription]': "draggable() ? ui.grid.locale.columnHeaderRoleDescription : null",
    '[attr.aria-describedby]': 'draggable() ? dnd?.describedById : null',
    '[attr.aria-disabled]': 'draggable() ? dragDisabled() : null',
    '[style.font-weight]': "'var(--dg-header-font-weight)'",
    // While a column is dragged over it, the hover colour marks the drop target.
    '[style.background-color]': '(!over() && headerBg()) || null',
  },
  template: `
    @if (over()) {
      <span aria-hidden="true" class="absolute inset-y-1 start-0 w-0.5 rounded bg-dg-accent"></span>
    }
    <div [class]="'flex min-w-0 flex-1 items-center gap-1 ' + justify[align().headerAlign]">
      @if (renaming()) {
        <gw-rename-input [columnId]="id()" (closed)="renaming.set(false)" />
      } @else {
        <span [class]="'truncate ' + textAlign[align().headerAlign]">
          @if (header().isPlaceholder) {
          } @else if (renamed()) {
            {{ label() }}
          } @else {
            <ng-template [flexRender]="header().column.columnDef.header" [flexRenderProps]="context()" let-value>{{ value }}</ng-template>
          }
        </span>
      }
      <gw-sort-indicator [direction]="sorted()" [index]="header().column.getSortIndex()" [multi]="ui.grid.config.sorting.length > 1" />
    </div>
    @if (filtered()) {
      <span class="shrink-0 text-dg-accent" role="img" [attr.aria-label]="ui.grid.locale.activeFilters">
        <svg gwIcon="filter" [attr.fill]="'currentColor'" [width]="12" [height]="12"></svg>
      </span>
    }
    @if (!renaming() && (canFilter() || !isSystem())) {
      <span
        [class]="'absolute inset-y-0 end-1.5 flex items-center gap-0.5 bg-dg-header ps-1 opacity-0 group-hover/header:opacity-100 focus-within:opacity-100 ' + (menuOpen() || filterOpen() ? 'opacity-100' : '')"
        [style.background-color]="headerBg() ?? null"
      >
        @if (canFilter()) {
          <button
            #filterBtn
            type="button"
            [attr.aria-label]="ui.grid.locale.filter + ' ' + label()"
            aria-haspopup="dialog"
            [attr.aria-expanded]="filterOpen()"
            (pointerdown)="$event.stopPropagation()"
            (mousedown)="$event.stopPropagation()"
            (touchstart)="$event.stopPropagation()"
            (keydown)="$event.stopPropagation()"
            (click)="$event.stopPropagation(); ui.filterOpenFor.set(filterOpen() ? null : id())"
            [class]="'rounded p-0.5 hover:bg-dg-hover ' + (filtered() ? 'text-dg-accent' : 'text-dg-muted')"
          >
            <svg gwIcon="filter" [attr.fill]="filtered() ? 'currentColor' : 'none'"></svg>
          </button>
        }
        @if (!isSystem()) {
          <button
            #menuBtn
            type="button"
            [attr.aria-label]="ui.grid.locale.columnMenu(label())"
            aria-haspopup="menu"
            [attr.aria-expanded]="menuOpen()"
            (pointerdown)="$event.stopPropagation()"
            (mousedown)="$event.stopPropagation()"
            (touchstart)="$event.stopPropagation()"
            (keydown)="$event.stopPropagation()"
            (click)="$event.stopPropagation(); menuOpen.set(!menuOpen())"
            class="rounded p-0.5 text-dg-muted hover:bg-dg-hover"
          >
            <svg gwIcon="menu"></svg>
          </button>
        }
      </span>
    }
    @if (header().column.getCanResize() && !isSystem()) {
      <div gw-resize-handle [header]="header()" [label]="ui.grid.locale.resizeColumn(label())" (autosize)="autosize()"></div>
    }
    @if (menuOpen()) {
      <gw-header-menu [column]="header().column" [isGroup]="isGroup()" [anchor]="menuBtn()?.nativeElement" [open]="true" [rename]="canRename() ? startRename : undefined" (closed)="menuOpen.set(false)" />
    }
    @if (filterOpen()) {
      <gw-popover [open]="true" [anchor]="filterBtn()?.nativeElement" [container]="ui.portal() ?? null" (closed)="ui.filterOpenFor.set(null)" [label]="ui.grid.locale.filter + ' ' + label()">
        <gw-column-filter [column]="header().column" />
      </gw-popover>
    }
  `,
})
export class HeaderCell<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly header = input.required<GridHeader<TData>>();
  /** Number of header rows this cell spans (leaf columns span the remaining rows). */
  readonly rowSpan = input.required<number>();
  readonly ariaColIndex = input.required<number | undefined>();
  /** The sibling ids of this header's drop list; unset where columns don't move. */
  readonly siblings = input<readonly string[] | null>(null);
  protected readonly dnd = inject(ColumnDndContext, { optional: true });

  protected readonly justify = justify;
  protected readonly textAlign = textAlign;
  protected readonly menuOpen = signal(false);
  protected readonly renaming = signal(false);
  protected readonly startRename = () => this.renaming.set(true);
  protected readonly menuBtn = viewChild<ElementRef<HTMLButtonElement>>('menuBtn');
  protected readonly filterBtn = viewChild<ElementRef<HTMLButtonElement>>('filterBtn');

  protected readonly id = computed(() => this.header().column.id);
  protected readonly isGroup = computed(() => this.header().subHeaders.length > 0 || this.header().column.columns.length > 0);
  protected readonly isSystem = computed(() => isSystemColumn(this.id()));
  protected readonly label = computed(() => this.ui.grid.getLabel(this.id()));
  private readonly renamable = computed(() => isRenamable(this.ui.grid.getColumnInfo(this.id())));
  protected readonly canRename = computed(() => !!this.ui.props().columnRenaming && this.renamable());
  protected readonly renamed = computed(() => this.renamable() && !!this.ui.grid.config.columnLabels?.[this.id()]);
  protected readonly align = computed(() => this.ui.grid.actions.getAlign(this.id()));
  protected readonly headerBg = computed(() => this.header().column.columnDef.meta?.headerBgColor);
  protected readonly filterOpen = computed(() => this.ui.filterOpenFor() === this.id());
  protected readonly context = computed(() => this.header().getContext());
  protected readonly sorted = computed(() => this.header().column.getIsSorted());
  protected readonly canSort = computed(() => !this.isGroup() && this.header().column.getCanSort());
  protected readonly canFilter = computed(() => !this.isGroup() && !this.isSystem() && this.header().column.getCanFilter());
  protected readonly filtered = computed(() => !this.isGroup() && this.header().column.getIsFiltered());
  protected readonly ariaSort = computed(() => {
    const s = this.sorted();
    return s === 'asc' ? 'ascending' : s === 'desc' ? 'descending' : this.canSort() ? 'none' : null;
  });
  protected readonly draggable = computed(() => !!this.dnd && !!this.siblings() && !this.isSystem());
  protected readonly dragDisabled = computed(() => !this.ui.grid.actions.canMoveColumn(this.id()));
  protected readonly keyboardDragging = computed(() => this.dnd?.keyboard()?.id === this.id());
  protected readonly over = computed(() => {
    const drag = this.dnd?.keyboard();
    return !!drag && drag.over === this.id() && drag.id !== this.id();
  });
  protected readonly cls = computed(
    () =>
      `dg-cell group/header relative flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header text-dg-header-text select-none ${this.canSort() ? 'cursor-pointer' : ''} ${this.over() ? 'bg-dg-hover' : ''} ${this.ui.classNames().headerCell ?? ''}`,
  );

  constructor() {
    // A header that goes away mid keyboard drag ends it, as dnd-kit's sensor does when its element unmounts.
    inject(DestroyRef).onDestroy(() => this.dnd?.cancel(untracked(this.id)));
  }

  protected onClick(e: MouseEvent): void {
    if (!this.canSort()) return;
    this.header().column.getToggleSortingHandler()?.(e);
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (e.target !== e.currentTarget || e.defaultPrevented) return;
    // The keyboard drag (React: dnd-kit's keyboard sensor; Space picks the column up).
    if (this.draggable() && this.dnd?.keydown(e, this.id(), this.keyboardSiblings(), this.dragDisabled())) return;
    if (e.key === 'F2' && this.canRename()) {
      e.preventDefault();
      this.startRename();
    } else if (e.key === 'Enter' && this.canSort()) {
      e.preventDefault();
      this.header().column.toggleSorting(undefined, e.shiftKey);
    } else if (e.key === 'ArrowDown' && e.altKey && this.canFilter()) {
      e.preventDefault();
      this.ui.filterOpenFor.set(this.id());
    } else if ((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu') {
      e.preventDefault();
      this.menuOpen.set(true);
    }
  }

  /**
   * The shown columns this one can move among, in order. From the column tree, not the drop list: a root leaf sits in
   * the last header row and root groups in the first, but React's collision finds them all by position. In screen order
   * (pinned start | center | end), as dnd-kit moves by coordinates.
   */
  private keyboardSiblings(): string[] {
    const { grid } = this.ui;
    const parentId = grid.columnIndex.get(this.id())?.parentId ?? null;
    const nodes = parentId === null ? grid.columnTree : (grid.columnIndex.get(parentId)?.children ?? []);
    const position = untracked(this.ui.layout).ariaColIndex;
    const first = (n: ColumnNode) => Math.min(...getLeafIds(n).map((id) => position.get(id) ?? Infinity));
    return nodes
      .map((n) => ({ id: n.id, at: first(n) }))
      .filter((n) => n.at !== Infinity)
      .sort((a, b) => a.at - b.at)
      .map((n) => n.id);
  }

  protected onFocusOut(e: FocusEvent): void {
    if (e.target === e.currentTarget) this.dnd?.cancel(this.id());
  }

  protected onContextMenu(e: MouseEvent): void {
    if (this.isSystem()) return;
    e.preventDefault();
    this.menuOpen.set(true);
  }

  protected autosize(): void {
    this.ui.autosize(this.header().getLeafHeaders().map((h) => h.column.id));
  }
}

@Component({
  selector: '[gw-placeholder-header-cell]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', class: 'h-full shrink-0 border-e border-dg-border bg-dg-header', '[style.width.px]': 'width()' },
  template: '',
})
export class PlaceholderHeaderCell {
  readonly width = input.required<number>();
}
