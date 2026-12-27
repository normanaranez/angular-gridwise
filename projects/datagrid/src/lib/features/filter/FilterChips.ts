import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { injectGridUi } from '../../components/GridContext';
import { Icon } from '../../components/Icons';
import { isColumnFilterValue, type ColumnFilterValue, type GridLocale } from '@gridwise/core';
import { splitConditions } from './conditions';

export function describeFilter(v: ColumnFilterValue, t: GridLocale): string {
  if (v.kind !== 'set' && v.more?.length) {
    const join = (v.join === 'or' ? t.filterOr : t.filterAnd).toLowerCase();
    return splitConditions(v).map((c) => describeFilter(c, t)).reduce((first, second) => t.filterJoined(first, join, second));
  }
  switch (v.kind) {
    case 'text': {
      const ops = { contains: t.filterContains, notContains: t.filterNotContains, equals: t.filterEquals, startsWith: t.filterStartsWith, endsWith: t.filterEndsWith, blank: t.filterBlank, notBlank: t.filterNotBlank };
      return v.op === 'blank' || v.op === 'notBlank' ? ops[v.op] : `${ops[v.op].toLowerCase()} “${v.value ?? ''}”`;
    }
    case 'number': {
      const sym = { equals: '=', notEquals: '≠', lessThan: '<', lessThanOrEqual: '≤', greaterThan: '>', greaterThanOrEqual: '≥' };
      const op = v.op;
      if (op === 'blank') return t.filterBlank;
      if (op === 'notBlank') return t.filterNotBlank;
      if (op === 'between') return `${v.value ?? ''} – ${v.valueTo ?? ''}`;
      return `${sym[op as keyof typeof sym]} ${v.value ?? ''}`;
    }
    case 'date': {
      const ops = { on: t.filterOn, before: t.filterBefore, after: t.filterAfter, between: t.filterBetween, today: t.filterToday, last7Days: t.filterLast7Days, thisMonth: t.filterThisMonth, blank: t.filterBlank, notBlank: t.filterNotBlank };
      if (v.op === 'between') return `${v.value ?? ''} – ${v.valueTo ?? ''}`;
      return v.value ? `${ops[v.op].toLowerCase()} ${v.value}` : ops[v.op];
    }
    case 'set':
      return v.values.length > 3 ? `${v.values.slice(0, 3).join(', ')} +${v.values.length - 3}` : v.values.join(', ');
  }
}

/** One chip per active filter with a remove button, plus "Clear all filters". */
@Component({
  selector: 'gw-filter-chips',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    @if (filters().length > 0 || search()) {
      <div role="region" [attr.aria-label]="t().activeFilters" class="flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 text-xs">
        @if (search()) {
          <span class="inline-flex items-center gap-1 rounded-full bg-dg-hover px-2 py-0.5">
            {{ t().search }}: “{{ search() }}”
            <button type="button" [attr.aria-label]="t().clearSearch" class="rounded-full hover:text-dg-danger" (click)="grid.actions.setGlobalFilter('')">
              <svg gwIcon="close" [width]="12" [height]="12"></svg>
            </button>
          </span>
        }
        @for (f of filters(); track f.id) {
          <span class="inline-flex items-center gap-1 rounded-full bg-dg-hover px-2 py-0.5">
            <strong class="font-semibold">{{ grid.getLabel(f.id) }}</strong>
            {{ describe(f.value) }}
            <button
              type="button"
              [attr.aria-label]="t().clearFilter + ' ' + grid.getLabel(f.id)"
              class="rounded-full hover:text-dg-danger"
              (click)="grid.actions.setColumnFilter(f.id, undefined)"
            >
              <svg gwIcon="close" [width]="12" [height]="12"></svg>
            </button>
          </span>
        }
        <button type="button" class="ms-1 rounded-dg px-1.5 py-0.5 text-dg-accent hover:bg-dg-hover" (click)="grid.actions.clearFilters()">
          {{ t().clearAllFilters }}
        </button>
      </div>
    }
  `,
})
export class FilterChips {
  private readonly ui = injectGridUi();
  protected get grid() {
    return this.ui.grid;
  }
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly filters = computed(() => this.ui.grid.config.columnFilters.filter((f) => isColumnFilterValue(f.value)));
  protected readonly search = computed(() => this.ui.grid.config.globalFilter ?? '');

  protected describe(v: unknown): string {
    return describeFilter(v as ColumnFilterValue, this.t());
  }
}
