import { DestroyRef, Directive, ElementRef, afterNextRender, inject, input, signal } from '@angular/core';

/** Fades and lifts its content in the first time it scrolls into view. `revealDelay` staggers siblings. */
@Directive({
  selector: '[gwReveal]',
  host: { class: 'gw-reveal', '[class.is-visible]': 'shown()', '[style.--d]': 'revealDelay()' },
})
export class Reveal {
  readonly revealDelay = input(0);
  protected readonly shown = signal(false);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') {
        this.shown.set(true);
        return;
      }
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            this.shown.set(true);
            io.disconnect();
          }
        },
        { rootMargin: '0px 0px -8% 0px' },
      );
      io.observe(el);
      destroyRef.onDestroy(() => io.disconnect());
    });
  }
}
