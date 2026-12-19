import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';

/**
 * A visually hidden live region. Each message is cleared first and set on the next frame,
 * so the same message twice in a row is read again.
 */
@Component({
  selector: '[gw-announcer]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'dg-sr', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
  template: '{{ text() }}',
})
export class Announcer {
  protected readonly text = signal('');
  private frame = 0;

  constructor() {
    // Only a pending frame is cancelled: destroy also runs on the server, where there is no cancelAnimationFrame.
    inject(DestroyRef).onDestroy(() => {
      if (this.frame) cancelAnimationFrame(this.frame);
    });
  }

  announce(next: string): void {
    this.text.set('');
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.text.set(next));
  }
}
