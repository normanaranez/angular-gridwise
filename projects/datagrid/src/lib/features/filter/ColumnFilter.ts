import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, untracked } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { FilterType, GridColumn, GridColumnMeta } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { DateFilter } from './filters/DateFilter';
import { NumberFilter } from './filters/NumberFilter';
import { SetFilter, type SetFilterOptions } from './filters/SetFilter';
import { TextFilter } from './filters/TextFilter';
import {
  isColumnFilterValue,
  isFilterEmpty,
  stableStringify,
  type ColumnFilterValue,
  type DateFilterValue,
  type NumberFilterValue,
  type SetFilterValue,
  type TextFilterValue,
} from '@gridwise/core';

export function getFilterType(meta: GridColumnMeta | undefined): FilterType {
  if (meta?.filterType) return meta.filterType;
  if (meta?.dataType === 'number') return 'number';
  if (meta?.dataType === 'date') return 'date';
  return 'text';
}

/** What the grid stores for a filter, as a key; the same for no filter and an unfinished one. */
const filterKey = (v: ColumnFilterValue | undefined): string => (isFilterEmpty(v) ? '' : stableStringify(v));

interface Draft {
  value: ColumnFilterValue | undefined;
  sent: string;
}

/**
 * The filter editor for one column, chosen by `meta.filterType`. The grid stores only finished filters, so the editor
 * keeps what the user entered (a condition without its value) as a draft. `active: false` (a collapsed sidebar
 * section) drops the draft.
 */
@Component({
  selector: 'gw-column-filter',
  imports: [TextFilter, NumberFilter, DateFilter, SetFilter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex w-64 flex-col gap-2 p-2' },
  template: `
    @switch (type()) {
      @case ('text') {
        <gw-text-filter [value]="$any(valueOf('text'))" (changed)="onEdit($event)" [label]="label()" />
      }
      @case ('number') {
        <gw-number-filter [value]="$any(valueOf('number'))" (changed)="onEdit($event)" [label]="label()" />
      }
      @case ('date') {
        <gw-date-filter [value]="$any(valueOf('date'))" (changed)="onEdit($event)" [label]="label()" />
      }
      @default {
        <gw-set-filter [value]="$any(valueOf('set'))" (changed)="onChange($event)" [label]="label()" [options]="options()" />
      }
    }
    <div class="flex justify-end">
      <button
        type="button"
        class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover disabled:opacity-40"
        [disabled]="!value()"
        (click)="onClear()"
      >{{ ui.grid.locale.clearFilter }}</button>
    </div>
  `,
})
export class ColumnFilter<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly column = input.required<GridColumn<TData>>();
  readonly active = input(true);

  protected readonly type = computed(() => getFilterType(this.column().columnDef.meta));
  protected readonly label = computed(() => this.ui.grid.getLabel(this.column().id));
  protected readonly value = computed<ColumnFilterValue | undefined>(() => {
    const raw = this.ui.grid.config.columnFilters.find((f) => f.id === this.column().id)?.value;
    return isColumnFilterValue(raw) ? raw : undefined;
  });

  private readonly key = computed(() => filterKey(this.value()));
  // Recomputed when the filter changes, not on every render: an app may apply its `config` input later.
  private readonly draft = linkedSignal<string | null, Draft | null>({
    source: () => (this.active() ? this.key() : null),
    computation: (key, previous) => (previous?.value?.sent === key ? previous.value : null),
  });

  protected valueOf(kind: ColumnFilterValue['kind']): TextFilterValue | NumberFilterValue | DateFilterValue | SetFilterValue | undefined {
    const draft = kind === 'set' ? null : this.draft();
    const v = draft ? draft.value : this.value();
    return v?.kind === kind ? v : undefined;
  }

  protected onEdit(v: ColumnFilterValue | undefined): void {
    const sent = filterKey(v);
    // Compared with what was sent last: the app may not have applied it yet.
    const last = untracked(() => this.draft()?.sent ?? this.key());
    this.draft.set({ value: v, sent });
    if (sent !== last) this.onChange(v);
  }

  protected onClear(): void {
    this.draft.set(null);
    this.onChange(undefined);
  }

  protected onChange(v: ColumnFilterValue | undefined): void {
    untracked(() => this.ui.grid.actions.setColumnFilter(this.column().id, v));
  }

  // The other columns' filters and the search, as a key: an editor that stays open (the sidebar's Filters tab) asks
  // for options again when they change, even if the row count doesn't.
  private readonly contextKey = computed(() => {
    const { columnFilters, globalFilter } = this.ui.grid.config;
    const id = this.column().id;
    return stableStringify([columnFilters.filter((f) => f.id !== id), globalFilter]);
  });

  protected readonly options = computed<SetFilterOptions>(() => {
    if (this.type() !== 'set') return [];
    const column = this.column();
    const meta = column.columnDef.meta;
    if (meta?.filterOptions) return [...meta.filterOptions];
    const getFilterOptions = this.ui.getFilterOptions;
    if (getFilterOptions && this.ui.grid.data.isServer) {
      this.contextKey();
      const { columnFilters, globalFilter } = untracked(() => this.ui.grid.config);
      const others = columnFilters.filter((f) => f.id !== column.id);
      return (signal: AbortSignal) => getFilterOptions(column.id, { signal, columnFilters: others, globalFilter });
    }
    const values = new Set<string>();
    for (const key of column.getFacetedUniqueValues().keys()) values.add(key === null || key === undefined ? '' : String(key));
    return [...values].sort((a, b) => a.localeCompare(b, this.ui.grid.locale.code));
  });
}
