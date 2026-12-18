import { ChangeDetectionStrategy, Component, input, resource } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { EXAMPLES } from './registry';

/** A live example in a page: the component registered under `name`, in a card. */
@Component({
  selector: 'gw-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet],
  host: { class: 'not-prose my-6 block' },
  template: `
    <div class="gw-card p-4">
      @if (component.hasValue()) {
        <ng-container *ngComponentOutlet="component.value()" />
      } @else if (unknown()) {
        <p class="text-sm text-red-600">Unknown example "{{ name() }}"</p>
      }
    </div>
  `,
})
export class Example {
  readonly name = input.required<string>();
  protected readonly unknown = () => !(this.name() in EXAMPLES);
  protected readonly component = resource({
    params: () => EXAMPLES[this.name()],
    loader: ({ params }) => params(),
  });
}
