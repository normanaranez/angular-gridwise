import { LocationStrategy } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { CURRENT_FRAMEWORK, FRAMEWORKS, type Framework } from '../brand/frameworks';
import { FrameworkIcon } from './framework-icon';

const current = FRAMEWORKS.find((f) => f.id === CURRENT_FRAMEWORK)!;
let nextId = 0;

/**
 * One button showing this site's framework; it opens a list of every framework (from `FRAMEWORKS`, so adding one
 * needs no change here), each linking to the page you're on in that framework's docs. The sites share their paths.
 */
@Component({
  selector: 'gw-framework-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FrameworkIcon],
  host: { '(keydown)': 'onKeydown($event)', '(focusout)': 'onFocusOut($event)', '(document:pointerdown)': 'onDocumentPointer($event)' },
  template: `
    <nav aria-label="Framework" class="relative">
      <button
        #button
        type="button"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="listId"
        title="Switch framework"
        (click)="setOpen(!open())"
        class="flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm font-semibold text-heading transition-colors hover:bg-hover"
      >
        <gw-framework-icon [id]="current.id" [size]="16" />{{ current.name }}
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false" class="text-fg-muted transition-transform" [class.rotate-180]="open()">
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      @if (open()) {
        <div [id]="listId" class="absolute top-full z-50 mt-2 w-64 rounded-xl border border-line bg-page p-1.5 shadow-lg" [class.end-0]="align() === 'end'" [class.start-0]="align() !== 'end'">
          <p class="px-2.5 pt-1.5 pb-2 text-xs font-bold tracking-wider text-fg-muted uppercase">GridWise for</p>
          <ul class="flex flex-col gap-0.5">
            @for (f of frameworks; track f.id) {
              <li>
                <a [href]="hrefFor(f)" [attr.aria-current]="f === current ? 'page' : null" class="flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-hover" [class.bg-hover]="f === current" (click)="onPick($event, f)">
                  <gw-framework-icon [id]="f.id" [size]="20" />
                  <span class="flex min-w-0 flex-col">
                    <span class="text-sm font-semibold text-heading">{{ f.name }}</span>
                    <span class="truncate font-mono text-[11px] text-fg-muted">{{ f.pkg }}</span>
                  </span>
                  @if (f === current) {
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false" class="ms-auto text-link">
                      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  }
                </a>
              </li>
            }
          </ul>
        </div>
      }
    </nav>
  `,
})
export class FrameworkSwitcher {
  /** Which edge of the button the list lines up with. */
  readonly align = input<'start' | 'end'>('start');

  protected readonly current = current;
  protected readonly frameworks = FRAMEWORKS;
  protected readonly listId = `gw-framework-list-${nextId++}`;

  private readonly router = inject(Router);
  private readonly location = inject(LocationStrategy);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  /** The page you're on: router path, fragment, and both as a path relative to a docs root. */
  protected readonly here = computed(() => {
    const [beforeHash = '', fragment] = this.url().split('#');
    const path = beforeHash.split('?')[0] || '/';
    return { path, fragment, relative: path.replace(/^\//, '') + (fragment ? `#${fragment}` : '') };
  });

  // Open for one path only, so navigating (the list's own link included) closes it.
  private readonly openOn = signal<string | null>(null);
  protected readonly open = computed(() => this.openOn() === this.here().path);

  /** The page you're on in `f`'s docs; this site's own link stays under the deploy base. */
  protected hrefFor(f: Framework): string {
    const { path, fragment, relative } = this.here();
    return f === current ? this.location.prepareExternalUrl(path + (fragment ? `#${fragment}` : '')) : f.docs + relative;
  }

  /** This site's entry is the page you're on: a plain click only closes the list (a new tab still opens it). */
  protected onPick(event: MouseEvent, f: Framework): void {
    if (f !== current || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.setOpen(false);
  }

  protected setOpen(next: boolean): void {
    this.openOn.set(next ? this.here().path : null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.open()) return;
    // Close only the list, not a drawer around it.
    event.stopPropagation();
    this.setOpen(false);
    this.button().nativeElement.focus();
  }

  // Tabbing out closes the list. A click on the list's own text moves focus to nothing (relatedTarget null), which
  // must not close it; clicks outside are the pointerdown listener's job.
  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (this.open() && to && !this.host.nativeElement.contains(to)) this.setOpen(false);
  }

  protected onDocumentPointer(event: PointerEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.setOpen(false);
  }
}
