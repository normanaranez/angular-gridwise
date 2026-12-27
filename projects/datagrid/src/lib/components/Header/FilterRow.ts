import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, untracked } from '@angular/core';
import { injectDebouncer } from '@tanstack/angular-pacer';
import type { RowData } from '@tanstack/angular-table';
import type { GridColumn } from '../../types';
import { injectGridUi } from '../GridContext';
import { getFilterType } from '../../features/filter/ColumnFilter';
import { describeFilter } from '../../features/filter/FilterChips';
import { dateOpNeedsValue, isColumnFilterValue, type ColumnFilterValue } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';
import { Icon } from '../Icons';

function toText(v: ColumnFilterValue | undefined): string {
  if (!v) return '';
  if (v.kind === 'text') return v.value ?? '';
  if (v.kind === 'number') return v.value === undefined ? '' : String(v.value);
  if (v.kind === 'date') return (dateOpNeedsValue(v.op) && v.value) || '';
  return v.values.join(', ');
}

/** A compact filter input under each column header ("floating filter"). */
@Component({
  selector: '[gw-floating-filter]',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'gridcell',
    '[class]': 'cls()',
    '[style.width.px]': 'column().getSize()',
  },
  template: `
    @if (active()) {
      @if (type() === 'set' || several()) {
        <button
          type="button"
          class="flex h-6 w-full items-center gap-1 truncate rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-start text-dg-muted"
          [attr.aria-label]="label()"
          (click)="ui.filterOpenFor.set(column().id)"
        >
          <svg gwIcon="filter"></svg>
          <span class="truncate">{{ valueText() }}</span>
        </button>
      } @else {
        <input
          [type]="type() === 'number' ? 'number' : type() === 'date' ? 'date' : 'text'"
          [attr.aria-label]="label()"
          [value]="text()"
          (input)="onInput($any($event.target).value)"
          (keydown)="$event.stopPropagation()"
          class="h-6 w-full min-w-0 rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-dg-text outline-none focus-visible:border-dg-accent"
        />
      }
    }
  `,
})
export class FloatingFilter<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly column = input.required<GridColumn<TData>>();
  protected readonly type = computed(() => getFilterType(this.column().columnDef.meta));
  private readonly value = computed<ColumnFilterValue | undefined>(() => {
    const raw = this.ui.grid.config.columnFilters.find((f) => f.id === this.column().id)?.value;
    return isColumnFilterValue(raw) ? raw : undefined;
  });
  /** The filter, when it has several conditions. An input holds one: typing would erase the others. */
  protected readonly several = computed(() => {
    const v = this.value();
    return v && v.kind !== 'set' && v.more?.length ? v : undefined;
  });
  protected readonly valueText = computed(() => {
    const several = this.several();
    return several ? describeFilter(several, this.ui.grid.locale) : toText(this.value());
  });
  protected readonly text = linkedSignal(() => toText(this.value()));
  protected readonly label = computed(() => `${this.ui.grid.locale.filter} ${this.ui.grid.getLabel(this.column().id)}`);
  protected readonly active = computed(() => !isSystemColumn(this.column().id) && this.column().getCanFilter());
  protected readonly cls = computed(() =>
    this.active()
      ? `flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header px-1 ${this.ui.classNames().filterCell ?? ''}`
      : 'h-full shrink-0 border-e border-b border-dg-border bg-dg-header',
  );

  private readonly commit = injectDebouncer(
    (s: string) =>
      untracked(() => {
        // Text typed before a filter with several conditions arrived would erase them.
        if (this.several()) return;
        const { grid } = this.ui;
        const id = this.column().id;
        const type = this.type();
        const value = this.value();
        if (type === 'number') {
          const n = s.trim() === '' ? undefined : Number(s);
          const op = value?.kind === 'number' ? value.op : 'equals';
          grid.actions.setColumnFilter(id, n === undefined ? undefined : { kind: 'number', op, value: n });
        } else if (type === 'date') {
          grid.actions.setColumnFilter(id, s ? { kind: 'date', op: value?.kind === 'date' && dateOpNeedsValue(value.op) ? value.op : 'on', value: s } : undefined);
        } else {
          grid.actions.setColumnFilter(id, s ? { kind: 'text', op: value?.kind === 'text' ? value.op : 'contains', value: s } : undefined);
        }
      }),
    { wait: 250 },
  );

  protected onInput(s: string): void {
    this.text.set(s);
    this.commit.maybeExecute(s);
  }
}

@Component({
  selector: '[gw-filter-row]',
  imports: [FloatingFilter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'row',
    class: 'flex',
    '[attr.aria-rowindex]': 'ui.grid.table.getHeaderGroups().length + 1',
    '[style.height.px]': 'Math.max(32, ui.rowHeight())',
    '[style.width.px]': 'ui.layout().totalWidth',
  },
  template: `
    @if (ui.layout().start.length) {
      <div class="dg-pinned-start sticky start-0 z-20 flex" [style.width.px]="ui.layout().startWidth">
        @for (c of ui.layout().start; track c.id) {
          <div gw-floating-filter [column]="c"></div>
        }
      </div>
    }
    <div class="flex" [style.width.px]="ui.layout().centerWidth">
      <div aria-hidden="true" class="shrink-0" [style.width.px]="ui.layout().centerOffset"></div>
      @for (c of ui.layout().visibleCenter; track c.id) {
        <div gw-floating-filter [column]="c"></div>
      }
    </div>
    @if (ui.layout().end.length) {
      <div class="dg-pinned-end sticky end-0 z-20 flex" [style.width.px]="ui.layout().endWidth">
        @for (c of ui.layout().end; track c.id) {
          <div gw-floating-filter [column]="c"></div>
        }
      </div>
    }
  `,
})
export class FilterRow<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  protected readonly Math = Math;
}
