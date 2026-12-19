import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID, computed, inject, input, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NPM_PACKAGE } from '../brand/links';

const MANAGERS = [
  { id: 'npm', command: 'npm install' },
  { id: 'pnpm', command: 'pnpm add' },
  { id: 'yarn', command: 'yarn add' },
  { id: 'bun', command: 'bun add' },
] as const;
type Manager = (typeof MANAGERS)[number]['id'];

const KEY = 'docs:pm';
const EVENT = 'docs:pm-change';
let nextId = 0;

function storedManager(): Manager {
  try {
    const v = localStorage.getItem(KEY);
    return MANAGERS.some((m) => m.id === v) ? (v as Manager) : 'npm';
  } catch {
    return 'npm';
  }
}

/**
 * Install command with npm / pnpm / yarn / bun tabs and a copy button.
 * The choice is remembered and shared by every instance on the site.
 */
@Component({
  selector: 'gw-install-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'not-prose gw-card block overflow-hidden' },
  template: `
    <div role="tablist" aria-label="Package manager" class="flex gap-1 border-b border-line px-2 pt-2">
      @for (m of managers; track m.id; let i = $index) {
        <button
          role="tab"
          type="button"
          [id]="uid + '-tab-' + m.id"
          [attr.aria-selected]="pm() === m.id"
          [attr.aria-controls]="uid + '-panel'"
          [tabIndex]="pm() === m.id ? 0 : -1"
          (click)="choose(m.id)"
          (keydown)="onKeyDown($event, i)"
          [class]="
            '-mb-px border-b-2 px-3 py-2 font-mono text-xs font-medium transition-colors ' +
            (pm() === m.id ? 'border-gw-blue-500 text-heading' : 'border-transparent text-fg-muted hover:text-heading')
          "
        >{{ m.id }}</button>
      }
    </div>
    <div role="tabpanel" [id]="uid + '-panel'" [attr.aria-labelledby]="uid + '-tab-' + pm()" class="flex items-center gap-3 px-4 py-3">
      <code class="min-w-0 flex-1 overflow-x-auto font-mono text-sm whitespace-nowrap text-heading"
        ><span aria-hidden="true" class="me-2 text-gw-blue-700 select-none dark:text-gw-mint-400">$</span>{{ command() }}</code
      >
      <button
        type="button"
        (click)="copy()"
        class="shrink-0 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-heading transition-colors hover:bg-hover"
      ><span aria-live="polite">{{ copied() ? 'Copied' : 'Copy' }}</span></button>
    </div>
  `,
})
export class InstallTabs {
  /** `@angular/cdk` is a peer dependency, which Yarn doesn't install by itself. */
  readonly pkg = input(`${NPM_PACKAGE} @angular/cdk`);

  protected readonly managers = MANAGERS;
  protected readonly uid = `gw-install-${nextId++}`;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly pm = signal<Manager>(this.browser ? storedManager() : 'npm');
  protected readonly copied = signal(false);
  protected readonly command = computed(() => `${MANAGERS.find((m) => m.id === this.pm())!.command} ${this.pkg()}`);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    if (!this.browser) return;
    // The change event carries the choice, so instances stay in step even when storage is blocked.
    const sync = (e: Event) => this.pm.set(e instanceof CustomEvent && e.type === EVENT ? (e.detail as Manager) : storedManager());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    });
  }

  protected choose(id: Manager): void {
    this.pm.set(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      // private mode: the choice just isn't remembered
    }
    window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
  }

  // Arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation).
  protected onKeyDown(e: KeyboardEvent, i: number): void {
    const n = MANAGERS.length;
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta && e.key !== 'Home' && e.key !== 'End') return;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + delta + n) % n;
    e.preventDefault();
    this.choose(MANAGERS[to]!.id);
    this.host.nativeElement.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus();
  }

  protected copy(): void {
    void navigator.clipboard?.writeText(this.command()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1500);
    });
  }
}
