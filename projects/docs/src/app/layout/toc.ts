import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { PageHeadings } from './page-headings';

@Component({
  selector: 'gw-toc',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @if (headings().length >= 2) {
      <nav aria-label="On this page" class="sticky top-24 hidden max-h-[calc(100vh-7rem)] w-56 shrink-0 overflow-auto text-sm xl:block">
        <p class="mb-3 text-xs font-bold tracking-wider text-heading uppercase">On this page</p>
        <ul class="space-y-2 border-s border-line">
          @for (h of headings(); track h.id) {
            <li [class]="h.level === 3 ? 'ps-6' : 'ps-3'">
              <a [routerLink]="path()" [fragment]="h.id" class="-ms-px block text-fg-muted transition-colors hover:text-heading">{{ h.text }}</a>
            </li>
          }
        </ul>
      </nav>
    }
  `,
})
export class Toc {
  protected readonly headings = inject(PageHeadings).headings;
  private readonly router = inject(Router);
  // The page's own path: a bare '#id' href would resolve against <base href> and leave the page.
  protected readonly path = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: this.router.url.split(/[?#]/)[0] },
  );
}
