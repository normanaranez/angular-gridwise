import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, linkedSignal, untracked } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { FilterType, GridColumn, GridColumnMeta } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { DateFilter } from './filters/DateFilter';
import { NumberFilter } from './filters/NumberFilter';
import { SetFilter, type SetFilterOptions } from './filters/SetFilter';
import { TextFilter } from './filters/TextFilter';
import { joinConditions, splitConditions, type ConditionFilter } from './conditions';
import {
  isColumnFilterValue,
  isFilterEmpty,
  normalizeFilter,
  stableStringify,
  type ColumnFilterValue,
  type FilterJoin,
} from '@gridwise/core';

export function getFilterType(meta: GridColumnMeta | undefined): FilterType {
  if (meta?.filterType) return meta.filterType;
  if (meta?.dataType === 'number') return 'number';
  if (meta?.dataType === 'date') return 'date';
  return 'text';
}

/** What the grid stores for a filter, as a key; the same for no filter and an unfinished one. */
const filterKey = (v: ColumnFilterValue | undefined): string => stableStringify((v && normalizeFilter(v)) ?? '');

const DEFAULT_CONDITION = {
  text: { kind: 'text', op: 'contains' },
  number: { kind: 'number', op: 'equals' },
  date: { kind: 'date', op: 'on' },
} as const satisfies Record<string, ConditionFilter>;

// React's useId.
let nextId = 0;

interface Draft {
  value: ColumnFilterValue | undefined;
  sent: string;
}

/**
 * The filter editor for one column, chosen by `meta.filterType`. The grid stores only finished filters, so the editor
 * keeps what the user entered (a condition without its value) as a draft. `active: false` (a collapsed sidebar
 * section) drops the draft. A filter with several conditions shows one block for each.
 */
@Component({
  selector: 'gw-column-filter',
  imports: [TextFilter, NumberFilter, DateFilter, SetFilter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex w-64 flex-col gap-2 p-2' },
  template: `
    @if (type() === 'set') {
      <gw-set-filter [value]="$any(value())" (changed)="onChange($event)" [label]="label()" [options]="options()" />
    } @else {
      @for (condition of blocks(); track $index; let i = $index) {
        @if (i === 1) {
          <div role="radiogroup" [attr.aria-label]="label() + ' ' + ui.grid.locale.filterJoin" class="flex gap-2 text-xs">
            @for (j of joins; track j) {
              <label class="flex items-center gap-1">
                <input type="radio" [name]="radioName" [checked]="join() === j" (change)="setJoin(j)" />
                {{ j === 'and' ? ui.grid.locale.filterAnd : ui.grid.locale.filterOr }}
              </label>
            }
          </div>
        }
        <div [attr.role]="i ? 'group' : null" [attr.aria-label]="i ? conditionLabel(i) : null" class="flex flex-col gap-2">
          @switch (type()) {
            @case ('text') {
              <gw-text-filter [value]="$any(condition)" (changed)="setCondition(i, $event)" [label]="conditionLabel(i)" />
            }
            @case ('number') {
              <gw-number-filter [value]="$any(condition)" (changed)="setCondition(i, $event)" [label]="conditionLabel(i)" />
            }
            @case ('date') {
              <gw-date-filter [value]="$any(condition)" (changed)="setCondition(i, $event)" [label]="conditionLabel(i)" [showPresets]="i === 0" />
            }
          }
          @if (i && condition) {
            <div class="flex justify-end">
              <button type="button" class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover" (click)="removeCondition(i)">{{
                ui.grid.locale.filterRemoveCondition
              }}</button>
            </div>
          }
        </div>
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

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly radioName = `dg-filter-join-${nextId++}`;
  protected readonly joins = ['and', 'or'] as const;
  private readonly joined = computed(() => {
    const draft = this.draft();
    const v = draft ? draft.value : this.value();
    return v && v.kind !== 'set' && v.kind === this.type() ? v : undefined;
  });
  protected readonly join = computed<FilterJoin>(() => (this.joined()?.join === 'or' ? 'or' : 'and'));
  /** The conditions to show; undefined for one that isn't there yet. */
  protected readonly blocks = computed<(ConditionFilter | undefined)[]>(() => {
    const joined = this.joined();
    const conditions = joined ? splitConditions(joined) : [];
    // An app's own filterFn doesn't know a second condition. A server and tree data don't use it.
    const customFn = this.column().columnDef.filterFn !== 'grid' && !this.ui.grid.table.options.manualFiltering;
    const offered = this.ui.props().filterConditions === 2 && !customFn && conditions.length === 1 && !isFilterEmpty(conditions[0]);
    return offered || !conditions.length ? [...conditions, undefined] : conditions;
  });

  protected conditionLabel(index: number): string {
    return index ? `${this.label()} ${this.ui.grid.locale.filterConditionNumber(index + 1)}` : this.label();
  }

  protected setCondition(index: number, v: ConditionFilter | undefined): void {
    this.onEdit(joinConditions(this.blocks().flatMap((c, i) => (i === index ? (v ?? []) : (c ?? []))), this.join()));
  }

  protected setJoin(next: FilterJoin): void {
    const kind = this.type();
    if (kind !== 'set') this.onEdit(joinConditions(this.blocks().map((c) => c ?? DEFAULT_CONDITION[kind]), next));
  }

  protected removeCondition(index: number): void {
    // Every block has one menu.
    this.host.querySelectorAll('select')[index - 1]?.focus();
    this.setCondition(index, undefined);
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
