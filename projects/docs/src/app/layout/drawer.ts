import { ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, effect, inject, input, output, viewChild } from '@angular/core';
import { Icon } from '../site/icon';
import { RepoLinks } from '../site/repo-links';
import { SponsorButton } from '../site/sponsor-buttons';
import { ExampleSettings } from '../site/example-settings';
import { FrameworkSwitcher } from '../site/framework-switcher';
import { SideNav } from './side-nav';

/** Slide-out navigation for small screens. */
@Component({
  selector: 'gw-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, RepoLinks, SponsorButton, SideNav, ExampleSettings, FrameworkSwitcher],
  host: { '(document:keydown.escape)': 'open() && closed.emit()' },
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-50 lg:hidden">
        <div class="gw-fade-in absolute inset-0 bg-gw-navy-950/60 backdrop-blur-sm" (click)="closed.emit()" aria-hidden="true"></div>
        <div
          #panel
          id="site-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
          class="gw-slide-in absolute inset-y-0 start-0 flex w-[min(20rem,88vw)] flex-col gap-5 overflow-auto border-e border-line bg-page p-4"
        >
          <div class="flex items-center justify-between">
            <span class="font-display font-bold text-heading">Menu</span>
            <button type="button" aria-label="Close navigation" (click)="closed.emit()" class="flex size-9 items-center justify-center rounded-[var(--radius-control)] text-heading hover:bg-hover">
              <gw-icon name="close" />
            </button>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <gw-repo-links />
            <gw-sponsor-button />
          </div>
          <gw-framework-switcher class="self-start" />
          <gw-example-settings [showLabel]="true" />
          <gw-side-nav (navigate)="closed.emit()" />
        </div>
      </div>
    }
  `,
})
export class Drawer {
  readonly open = input(false);
  readonly closed = output<void>();
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  constructor() {
    const document = inject(DOCUMENT);
    let opener: HTMLElement | null = null;
    // Focus moves into the panel on open and back to the button that opened it on close; the page doesn't scroll behind.
    effect(() => {
      const panel = this.panel()?.nativeElement;
      if (panel) {
        opener = document.activeElement as HTMLElement | null;
        panel.querySelector<HTMLElement>('button, a, input')?.focus();
        document.body.style.overflow = 'hidden';
      } else if (opener) {
        document.body.style.overflow = '';
        opener.focus();
        opener = null;
      }
    });
  }
}
