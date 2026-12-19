import { ChangeDetectionStrategy, Component, computed, input, output, signal, untracked } from '@angular/core';
import { injectDebouncer } from '@tanstack/angular-pacer';
import type { SidebarOptions, SidebarTab } from '../../types';
import { injectGridUi } from '../GridContext';
import { NgTemplateOutlet } from '@angular/common';
import { Icon, type IconName } from '../Icons';
import { SidebarTree } from './SidebarTree';
import { FiltersPanel } from './FiltersPanel';
import { ViewsPanel } from './ViewsPanel';
import { RowGroupsSection } from './RowGroupsSection';
import { inputClass } from '../../features/filter/filters/shared';

const icons = { columns: 'columns', filters: 'filter', views: 'views' } satisfies Record<SidebarTab, IconName>;

// React's useId.
let nextId = 0;

/**
 * AG Grid-style sidebar: a vertical strip with a button per tool panel (Columns, Filters, Views), always
 * shown, and the open panel beside it. A button opens its panel; the open panel's button closes it.
 * Which panel is open is session state; the config only stores whether the sidebar is open.
 */
@Component({
  selector: 'gw-columns-sidebar',
  imports: [Icon, NgTemplateOutlet, SidebarTree, FiltersPanel, ViewsPanel, RowGroupsSection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // A landmark only while a panel is open: many grids on one page would otherwise each add a "Columns" landmark.
  host: {
    '[attr.role]': "open() ? 'complementary' : null",
    '[attr.aria-label]': 'open() ? t().columns : null',
    'data-dg-sidebar': '',
    '[class]': "'relative flex shrink-0 bg-dg-bg ' + (ui.classNames().sidebar ?? '')",
  },
  template: `
    <ng-template #strip>
      <div
        role="tablist"
        [attr.aria-label]="t().columns"
        aria-orientation="vertical"
        data-dg-sidebar-strip=""
        [class]="'flex w-9 shrink-0 flex-col gap-1 bg-dg-header py-2 border-dg-border ' + (start() ? 'border-e' : 'border-s')"
      >
        @for (id of tabs(); track id) {
          @let active = open() && tab() === id;
          <button
            type="button"
            role="tab"
            [id]="tabId(id)"
            [attr.aria-selected]="active"
            [attr.aria-controls]="active ? panelId : null"
            [tabIndex]="tab() === id ? 0 : -1"
            (click)="choose(id)"
            (keydown)="onTabKey($event)"
            [title]="labels()[id]"
            [class]="
              'flex flex-col items-center gap-2 py-3 text-xs ' +
              (start() ? 'border-e-2 ' : 'border-s-2 ') +
              (active ? 'border-dg-accent bg-dg-bg font-semibold text-dg-accent' : 'border-transparent text-dg-header-text hover:bg-dg-bg hover:text-dg-text')
            "
          >
            <svg [gwIcon]="icons[id]"></svg>
            <span class="[writing-mode:vertical-rl]">{{ labels()[id] }}</span>
          </button>
        }
      </div>
    </ng-template>
    @if (buttons() && start()) {
      <ng-container *ngTemplateOutlet="strip" />
    }
    @if (open()) {
      <div
        [attr.role]="buttons() ? 'tabpanel' : null"
        [id]="panelId"
        [attr.aria-labelledby]="buttons() ? tabId(tab()) : uid + '-title'"
        [class]="'relative z-10 flex w-80 min-w-0 flex-col border-dg-border bg-dg-bg shadow-dg-menu ' + (start() ? 'border-e' : 'border-s')"
      >
        <div class="flex items-center justify-between gap-2 border-b border-dg-border bg-dg-header px-3 py-2">
          <span [id]="uid + '-title'" data-dg-sidebar-title="" class="truncate text-sm font-semibold text-dg-header-text">{{ labels()[tab()] }}</span>
          <button
            type="button"
            [attr.aria-label]="t().close"
            [title]="t().close"
            (click)="close()"
            class="inline-flex size-7 shrink-0 items-center justify-center rounded-dg text-dg-header-text hover:bg-dg-bg hover:text-dg-text"
          >
            <svg gwIcon="close"></svg>
          </button>
        </div>
        <div class="min-h-0 flex-1 overflow-auto">
          @switch (tab()) {
            @case ('columns') {
              <div class="flex flex-col gap-2 p-2">
                @if (ui.grid.groupingEnabled && ui.props().showGroupPanel) {
                  <gw-row-groups-section />
                }
                <div class="flex gap-1">
                  <input
                    type="search"
                    [class]="inputClass"
                    [placeholder]="t().searchColumns"
                    [attr.aria-label]="t().searchColumns"
                    [value]="searchInput()"
                    (input)="onSearch($any($event.target).value)"
                  />
                  <button type="button" class="shrink-0 rounded-dg px-2 text-xs text-dg-accent hover:bg-dg-hover" (click)="resetColumns()">
                    {{ t().resetColumns }}
                  </button>
                </div>
                <gw-sidebar-tree [search]="search()" />
              </div>
            }
            @case ('filters') {
              <gw-filters-panel />
            }
            @default {
              <gw-views-panel />
            }
          }
        </div>
      </div>
    }
    @if (buttons() && !start()) {
      <ng-container *ngTemplateOutlet="strip" />
    }
  `,
})
export class ColumnsSidebar {
  protected readonly ui = injectGridUi();
  readonly options = input.required<SidebarOptions>();
  readonly tabs = input.required<SidebarTab[]>();
  readonly open = input.required<boolean>();
  /** The panel to show (the grid keeps it, so `ref.openSidebar(tab)` can choose it). */
  readonly tab = input.required<SidebarTab>();
  readonly tabChange = output<SidebarTab>();
  /** Where focus goes when the panel closes and there is no button strip to return to. */
  readonly returnFocus = input.required<() => HTMLElement | null>();

  protected readonly icons = icons;
  protected readonly inputClass = inputClass;
  protected readonly uid = `dg-sidebar-${nextId++}`;
  protected readonly panelId = `${this.uid}-panel`;
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly buttons = computed(() => this.options().buttons !== false);
  protected readonly start = computed(() => this.options().position === 'left');
  protected readonly labels = computed<Record<SidebarTab, string>>(() => ({ columns: this.t().columns, filters: this.t().filters, views: this.t().views }));
  protected readonly searchInput = signal('');
  protected readonly search = signal('');
  private readonly debounced = injectDebouncer((v: string) => this.search.set(v), { wait: 200 });

  protected tabId(id: SidebarTab): string {
    return `${this.uid}-tab-${id}`;
  }

  protected onSearch(v: string): void {
    this.searchInput.set(v);
    this.debounced.maybeExecute(v);
  }

  protected resetColumns(): void {
    untracked(() => this.ui.grid.actions.resetColumns());
  }

  protected choose(id: SidebarTab): void {
    untracked(() => {
      if (this.open() && this.tab() === id) {
        this.ui.grid.actions.toggleSidebar(false);
        return;
      }
      this.tabChange.emit(id);
      if (!this.open()) this.ui.grid.actions.toggleSidebar(true);
    });
  }

  protected onTabKey(e: KeyboardEvent): void {
    const tabs = this.tabs();
    const i = tabs.indexOf(this.tab());
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : step ? (i + step + tabs.length) % tabs.length : -1;
    if (to < 0) return;
    e.preventDefault();
    const next = tabs[to] as SidebarTab;
    // Moving selects the panel to show; a closed sidebar stays closed until Enter, Space or a click.
    this.tabChange.emit(next);
    ((e.currentTarget as HTMLElement).parentElement?.querySelector(`#${CSS.escape(this.tabId(next))}`) as HTMLElement | null)?.focus();
  }

  protected close(): void {
    // The close button goes away with the panel; hand focus to the panel's button (or, without the strip, the
    // control that opened it) rather than <body>.
    (this.buttons() ? document.getElementById(this.tabId(this.tab())) : this.returnFocus()())?.focus();
    untracked(() => this.ui.grid.actions.toggleSidebar(false));
  }
}
