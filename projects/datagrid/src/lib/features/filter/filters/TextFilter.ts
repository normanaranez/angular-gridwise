import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { injectGridUi } from '../../../components/GridContext';
import type { TextFilterOp, TextFilterValue } from '@gridwise/core';
import { Field, inputClass } from './shared';

@Component({
  selector: 'gw-text-filter',
  imports: [Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-2' },
  template: `
    <label gw-filter-field [label]="t().filterOperator">
      <select
        [class]="inputClass"
        [value]="op()"
        [attr.aria-label]="label() + ' ' + t().filterOperator"
        (change)="changed.emit({ kind: 'text', op: $any($event.target).value, value: value()?.value ?? '' })"
      >
        @for (o of ops(); track o[0]) {
          <option [value]="o[0]" [selected]="o[0] === op()">{{ o[1] }}</option>
        }
      </select>
    </label>
    @if (needsValue()) {
      <label gw-filter-field [label]="t().filterValue">
        <input
          [class]="inputClass"
          [value]="value()?.value ?? ''"
          [attr.aria-label]="label() + ' ' + t().filterValue"
          (input)="changed.emit({ kind: 'text', op: op(), value: $any($event.target).value })"
        />
      </label>
    }
  `,
})
export class TextFilter {
  private readonly ui = injectGridUi();
  readonly value = input<TextFilterValue | undefined>();
  readonly label = input.required<string>();
  readonly changed = output<TextFilterValue | undefined>();
  protected readonly inputClass = inputClass;
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly op = computed<TextFilterOp>(() => this.value()?.op ?? 'contains');
  protected readonly ops = computed<[TextFilterOp, string][]>(() => {
    const t = this.t();
    return [
      ['contains', t.filterContains],
      ['notContains', t.filterNotContains],
      ['equals', t.filterEquals],
      ['startsWith', t.filterStartsWith],
      ['endsWith', t.filterEndsWith],
      ['blank', t.filterBlank],
      ['notBlank', t.filterNotBlank],
    ];
  });
  protected readonly needsValue = computed(() => this.op() !== 'blank' && this.op() !== 'notBlank');
}
