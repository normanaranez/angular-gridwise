import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { injectGridUi } from '../../../components/GridContext';
import type { NumberFilterOp, NumberFilterValue } from '@gridwise/core';
import { Field, inputClass } from './shared';

const toNum = (s: string): number | undefined => (s.trim() === '' ? undefined : Number(s));

@Component({
  selector: 'gw-number-filter',
  imports: [Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-2' },
  template: `
    <label gw-filter-field [label]="t().filterOperator">
      <select [class]="inputClass" [value]="op()" [attr.aria-label]="label() + ' ' + t().filterOperator" (change)="set({ op: $any($event.target).value })">
        @for (o of ops(); track o[0]) {
          <option [value]="o[0]" [selected]="o[0] === op()">{{ o[1] }}</option>
        }
      </select>
    </label>
    @if (op() !== 'blank' && op() !== 'notBlank') {
      <label gw-filter-field [label]="t().filterValue">
        <input
          type="number"
          [class]="inputClass"
          [value]="value()?.value ?? ''"
          [attr.aria-label]="label() + ' ' + t().filterValue"
          (input)="set({ value: toNum($any($event.target).value) })"
        />
      </label>
    }
    @if (op() === 'between') {
      <label gw-filter-field [label]="t().filterValueTo">
        <input
          type="number"
          [class]="inputClass"
          [value]="value()?.valueTo ?? ''"
          [attr.aria-label]="label() + ' ' + t().filterValueTo"
          (input)="set({ valueTo: toNum($any($event.target).value) })"
        />
      </label>
    }
  `,
})
export class NumberFilter {
  private readonly ui = injectGridUi();
  readonly value = input<NumberFilterValue | undefined>();
  readonly label = input.required<string>();
  readonly changed = output<NumberFilterValue | undefined>();
  protected readonly inputClass = inputClass;
  protected readonly toNum = toNum;
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly op = computed<NumberFilterOp>(() => this.value()?.op ?? 'equals');
  protected readonly ops = computed<[NumberFilterOp, string][]>(() => {
    const t = this.t();
    return [
      ['equals', t.filterEquals],
      ['notEquals', t.filterNotEquals],
      ['lessThan', t.filterLessThan],
      ['lessThanOrEqual', t.filterLessThanOrEqual],
      ['greaterThan', t.filterGreaterThan],
      ['greaterThanOrEqual', t.filterGreaterThanOrEqual],
      ['between', t.filterBetween],
      ['blank', t.filterBlank],
      ['notBlank', t.filterNotBlank],
    ];
  });

  protected set(patch: Partial<NumberFilterValue>): void {
    const next: NumberFilterValue = { kind: 'number', ...this.value(), op: this.op(), ...patch };
    this.changed.emit(next);
  }
}
