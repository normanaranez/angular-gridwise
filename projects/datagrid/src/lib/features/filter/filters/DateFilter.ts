import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { injectGridUi } from '../../../components/GridContext';
import type { DateFilterOp, DateFilterValue } from '@gridwise/core';
import { Field, inputClass } from './shared';

const PRESETS: DateFilterOp[] = ['today', 'last7Days', 'thisMonth'];

@Component({
  selector: 'gw-date-filter',
  imports: [Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-2' },
  template: `
    @if (showPresets()) {
      <div class="flex flex-wrap gap-1" role="group" [attr.aria-label]="label()">
        @for (p of presets; track p) {
          <button
            type="button"
            [attr.aria-pressed]="op() === p"
            (click)="changed.emit({ kind: 'date', op: p })"
            [class]="'rounded-dg border px-2 py-0.5 text-xs ' + (op() === p ? 'border-dg-accent bg-dg-accent text-dg-accent-text' : 'border-dg-input-border')"
          >{{ labelOf(p) }}</button>
        }
      </div>
    }
    <label gw-filter-field [label]="t().filterOperator">
      <select [class]="inputClass" [value]="op()" [attr.aria-label]="label() + ' ' + t().filterOperator" (change)="set({ op: $any($event.target).value })">
        @for (o of ops(); track o[0]) {
          <option [value]="o[0]" [selected]="o[0] === op()">{{ o[1] }}</option>
        }
      </select>
    </label>
    @if (!presets.includes(op()) && op() !== 'blank' && op() !== 'notBlank') {
      <label gw-filter-field [label]="t().filterValue">
        <input
          type="date"
          [class]="inputClass"
          [value]="value()?.value ?? ''"
          [attr.aria-label]="label() + ' ' + t().filterValue"
          (input)="set({ value: $any($event.target).value || undefined })"
        />
      </label>
    }
    @if (op() === 'between') {
      <label gw-filter-field [label]="t().filterValueTo">
        <input
          type="date"
          [class]="inputClass"
          [value]="value()?.valueTo ?? ''"
          [attr.aria-label]="label() + ' ' + t().filterValueTo"
          (input)="set({ valueTo: $any($event.target).value || undefined })"
        />
      </label>
    }
  `,
})
export class DateFilter {
  private readonly ui = injectGridUi();
  readonly value = input<DateFilterValue | undefined>();
  readonly label = input.required<string>();
  /** `false` leaves out the preset buttons; the menu still has them. */
  readonly showPresets = input(true);
  readonly changed = output<DateFilterValue | undefined>();
  protected readonly inputClass = inputClass;
  protected readonly presets = PRESETS;
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly op = computed<DateFilterOp>(() => this.value()?.op ?? 'on');
  protected readonly ops = computed<[DateFilterOp, string][]>(() => {
    const t = this.t();
    return [
      ['on', t.filterOn],
      ['before', t.filterBefore],
      ['after', t.filterAfter],
      ['between', t.filterBetween],
      ['today', t.filterToday],
      ['last7Days', t.filterLast7Days],
      ['thisMonth', t.filterThisMonth],
      ['blank', t.filterBlank],
      ['notBlank', t.filterNotBlank],
    ];
  });

  protected labelOf(op: DateFilterOp): string | undefined {
    return this.ops().find(([o]) => o === op)?.[1];
  }

  protected set(patch: Partial<DateFilterValue>): void {
    this.changed.emit({ kind: 'date', op: this.op(), ...this.value(), ...patch });
  }
}
