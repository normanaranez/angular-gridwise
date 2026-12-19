import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export const inputClass =
  'h-8 w-full rounded-dg border border-dg-input-border bg-dg-input px-2 text-dg-text outline-none focus-visible:border-dg-accent';

/** A labelled filter field. Angular: the host is React's `<label>`; the control is projected. */
@Component({
  selector: 'label[gw-filter-field]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-1 text-xs text-dg-muted' },
  template: `<span>{{ label() }}</span><ng-content />`,
})
export class Field {
  readonly label = input.required<string>();
}
