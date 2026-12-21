import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { hasPage } from '../pages';
import { LIB_VERSION } from '../version';
import { BrandLogo } from './brand-logo';
import { Icon } from './icon';
import { RepoLinks } from './repo-links';
import { CoffeeButton, SponsorButton } from './sponsor-buttons';
import { ExampleSettings } from './example-settings';
import { FrameworkSwitcher } from './framework-switcher';
import { ThemeToggle } from './theme-toggle';

const LINKS = [
  { to: '/getting-started', label: 'Docs' },
  { to: '/playground', label: 'Playground' },
  { to: '/api/props', label: 'API' },
  { to: '/theming', label: 'Theming' },
];

@Component({
  selector: 'gw-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, BrandLogo, Icon, RepoLinks, SponsorButton, CoffeeButton, ThemeToggle, ExampleSettings, FrameworkSwitcher],
  template: `
    <header class="gw-glass sticky top-0 z-40 border-b border-line">
      <div class="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          class="flex size-9 items-center justify-center rounded-[var(--radius-control)] text-heading hover:bg-hover lg:hidden"
          aria-label="Open navigation"
          [attr.aria-expanded]="menuOpen()"
          aria-controls="site-drawer"
          (click)="openMenu.emit()"
        >
          <gw-icon name="menu" />
        </button>
        <gw-brand-logo />
        <span class="hidden rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-fg-muted sm:inline">v{{ version }}</span>
        <gw-framework-switcher class="ms-2 hidden md:block" />
        <nav aria-label="Main" class="ms-4 hidden items-center gap-1 lg:flex">
          @for (l of links; track l.to) {
            <a
              [routerLink]="l.to"
              routerLinkActive="text-link"
              #rla="routerLinkActive"
              [class.text-heading]="!rla.isActive"
              class="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors hover:bg-hover"
              >{{ l.label }}</a
            >
          }
        </nav>
        <div class="ms-auto flex items-center gap-2">
          <div class="hidden 2xl:block"><gw-example-settings /></div>
          <gw-theme-toggle />
          <!-- On phones the header is full; the repo links move into the menu. -->
          <div class="hidden md:block"><gw-repo-links /></div>
          <div class="hidden items-center gap-2 sm:flex">
            <gw-sponsor-button />
            <gw-coffee-button />
          </div>
        </div>
      </div>
    </header>
  `,
})
export class SiteHeader {
  readonly menuOpen = input(false);
  readonly openMenu = output<void>();
  protected readonly version = LIB_VERSION;
  protected readonly links = LINKS.filter((l) => hasPage(l.to.slice(1)));
}
