import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../../components/Icons';

@Component({
  selector: 'gw-sort-indicator',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    @if (direction()) {
      <span class="inline-flex items-center gap-0.5 text-dg-accent" aria-hidden="true">
        <svg [gwIcon]="direction() === 'asc' ? 'arrowUp' : 'arrowDown'"></svg>
        @if (multi()) {
          <span class="min-w-3.5 rounded-full bg-dg-accent px-1 text-center text-[10px] leading-3.5 text-dg-accent-text">{{ index() + 1 }}</span>
        }
      </span>
    }
  `,
})
export class SortIndicator {
  readonly direction = input.required<false | 'asc' | 'desc'>();
  readonly index = input.required<number>();
  readonly multi = input.required<boolean>();
}
