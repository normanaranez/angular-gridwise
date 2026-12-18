import { ChangeDetectionStrategy, Component, computed, output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { nav } from '../nav';
import { hasPage } from '../pages';

@Component({
  selector: 'gw-side-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav aria-label="Documentation" class="flex flex-col gap-6 text-sm">
      <input
        type="search"
        aria-label="Search documentation"
        placeholder="Filter pages…"
        [value]="query()"
        (input)="query.set($any($event.target).value)"
        class="h-9 w-full rounded-[var(--radius-control)] border border-line bg-page px-3 text-heading placeholder:text-fg-muted"
      />
      @if (sections().length === 0) {
        <p class="text-fg-muted">No pages match “{{ query() }}”.</p>
      }
      @for (section of sections(); track section.title) {
        <div>
          <p class="mb-2 text-xs font-bold tracking-wider text-heading uppercase">{{ section.title }}</p>
          <ul class="space-y-0.5 border-s border-line">
            @for (p of section.pages; track p.slug) {
              <li>
                <a
                  [routerLink]="'/' + p.slug"
                  routerLinkActive="border-gw-blue-500 font-semibold text-link"
                  [routerLinkActiveOptions]="{ exact: true }"
                  #rla="routerLinkActive"
                  [class]="rla.isActive ? '' : 'border-transparent text-fg-muted hover:border-line-strong hover:text-heading'"
                  class="-ms-px flex items-center gap-2 border-s-2 py-1.5 ps-3 transition-colors"
                  (click)="navigate.emit()"
                >
                  {{ p.title }}
                  @if (p.advanced) {
                    <span class="rounded-full border border-line px-1.5 text-[10px] font-semibold tracking-wide text-fg-muted uppercase">Advanced</span>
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
export class SideNav {
  readonly navigate = output<void>();
  protected readonly query = signal('');
  protected readonly sections = computed(() => {
    const q = this.query().trim().toLowerCase();
    return nav
      .map((s) => ({
        ...s,
        pages: s.pages.filter((p) => hasPage(p.slug) && (!q || `${p.title} ${p.keywords ?? ''}`.toLowerCase().includes(q))),
      }))
      .filter((s) => s.pages.length);
  });
}
