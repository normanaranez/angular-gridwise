import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { allPages } from '../nav';
import { DocsSettings } from '../settings/docs-settings';
import { SiteFooter } from '../site/site-footer';
import { SiteHeader } from '../site/site-header';
import { Drawer } from './drawer';
import { SideNav } from './side-nav';
import { Toc } from './toc';

@Component({
  selector: 'gw-doc-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SiteHeader, SiteFooter, Drawer, SideNav, Toc],
  template: `
    <div class="flex min-h-screen flex-col">
      <a
        href="#content"
        class="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-[var(--radius-control)] focus:bg-page focus:px-4 focus:py-2 focus:font-semibold focus:text-heading focus:shadow-lg"
        >Skip to content</a
      >
      <gw-site-header [menuOpen]="menuOpen()" (openMenu)="menuOpen.set(true)" />
      <gw-drawer [open]="menuOpen()" (closed)="menuOpen.set(false)" />
      @if (full()) {
        <main id="content" class="gw-page-in flex-1"><router-outlet /></main>
      } @else {
        <div class="mx-auto flex w-full max-w-[90rem] flex-1 gap-10 px-4 sm:px-6">
          <aside class="hidden w-60 shrink-0 lg:sticky lg:top-16 lg:block lg:h-[calc(100vh-4rem)] lg:overflow-auto lg:py-8 lg:pe-2">
            <gw-side-nav />
          </aside>
          <main id="content" class="min-w-0 flex-1 py-10">
            <article class="gw-page-in prose-docs max-w-none"><router-outlet /></article>
          </main>
          <div class="py-10"><gw-toc /></div>
        </div>
      }
      <gw-site-footer />
    </div>
  `,
})
export class DocLayout {
  // Created here so the colour mode applies from the first render.
  protected readonly settings = inject(DocsSettings);
  protected readonly menuOpen = signal(false);
  private readonly router = inject(Router);
  private readonly path = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  protected readonly full = computed(() => {
    const slug = this.path().split(/[?#]/)[0].replace(/^\/|\/$/g, '');
    return allPages.find((p) => p.slug === slug)?.layout === 'full';
  });
}
