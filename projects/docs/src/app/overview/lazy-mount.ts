import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, TemplateRef, afterNextRender, contentChild, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

/**
 * Renders its `<ng-template>` only once it comes near the viewport, so the landing page's many live grids don't all
 * mount (and cost CPU) on first load. A template, not `<ng-content>`: projected components are created even when
 * the slot is hidden.
 */
@Component({
  selector: 'gw-lazy-mount',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { class: 'block', '[style.min-height.px]': 'height()' },
  template: `
    @if (mounted()) {
      <ng-container [ngTemplateOutlet]="content()" />
    } @else {
      <div class="ov-skeleton" [style.height.px]="height()" role="status" [attr.aria-label]="'Loading ' + label()"></div>
    }
  `,
})
export class LazyMount {
  readonly height = input.required<number>();
  readonly label = input.required<string>();
  protected readonly content = contentChild.required(TemplateRef);
  protected readonly mounted = signal(false);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') {
        this.mounted.set(true);
        return;
      }
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            this.mounted.set(true);
            io.disconnect();
          }
        },
        { rootMargin: '400px 0px' },
      );
      io.observe(el);
      destroyRef.onDestroy(() => io.disconnect());
    });
  }
}
