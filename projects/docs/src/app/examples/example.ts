import { ChangeDetectionStrategy, Component, computed, input, resource, signal } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { CodeBlock } from './code-block';
import { EXAMPLES, fileOf } from './registry';

/** `<gw-example name="Pinning">`: the example registered under `name`, runnable, with its exact source (React's `LiveExample`). */
@Component({
  selector: 'gw-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet, CodeBlock],
  host: { class: 'block' },
  template: `
    @if (entry(); as e) {
      <section class="not-prose gw-card my-8 overflow-hidden" [attr.aria-labelledby]="id()">
        <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <div class="flex items-baseline gap-2">
            <h3 [id]="id()" class="text-sm font-bold text-heading">{{ title() ?? name() }}</h3>
            <span class="font-mono text-xs text-fg-muted">{{ file() }}</span>
          </div>
          <div role="tablist" aria-label="Example view" class="flex gap-1 rounded-[var(--radius-control)] border border-line p-0.5 text-xs">
            @for (t of tabs; track t) {
              <button
                role="tab"
                type="button"
                [attr.aria-selected]="tab() === t"
                (click)="tab.set(t)"
                class="rounded-md px-3 py-1 font-medium capitalize transition-colors"
                [class]="tab() === t ? 'bg-gw-blue-600 text-white' : 'text-fg-muted hover:text-heading'"
              >{{ t }}</button>
            }
          </div>
        </div>
        @if (tab() === 'preview') {
          <div class="bg-page p-3 sm:p-4">
            @if (preview.hasValue()) {
              <ng-container *ngComponentOutlet="preview.value().frame; inputs: { example: preview.value().example }" />
            } @else {
              <div class="h-40 animate-pulse rounded-xl bg-surface" role="status" aria-label="Loading example"></div>
            }
          </div>
        } @else {
          <div class="px-4"><gw-code-block [code]="source.value() ?? ''" /></div>
        }
      </section>
    } @else {
      <p class="text-rose-600">Unknown example “{{ name() }}”.</p>
    }
  `,
})
export class Example {
  readonly name = input.required<string>();
  readonly title = input<string>();
  protected readonly tabs = ['preview', 'code'] as const;
  protected readonly tab = signal<'preview' | 'code'>('preview');
  protected readonly entry = computed(() => EXAMPLES[this.name()]);
  protected readonly file = computed(() => fileOf(this.name()));
  protected readonly id = computed(() => (this.title() ?? this.name()).toLowerCase().replace(/\W+/g, '-'));
  // The example and its theme frame load together, keeping the grid library out of the initial bundle.
  protected readonly preview = resource({
    params: () => this.entry(),
    loader: async ({ params }) => {
      const [example, frame] = await Promise.all([params.load(), import('./example-preview').then((m) => m.ExamplePreview)]);
      return { example, frame };
    },
  });
  protected readonly source = resource({ params: () => this.entry(), loader: ({ params }) => params.source() });
}
