import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BMC_URL, CONTACT_URL, GITHUB_URL, NPM_URL, SPONSOR_URL } from '../brand/links';
import { hasPage } from '../pages';
import { LIB_VERSION } from '../version';
import { BrandLogo } from './brand-logo';
import { Icon } from './icon';

interface FooterLink {
  label: string;
  to?: string;
  href?: string;
}

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Docs',
    links: [
      { label: 'Getting started', to: '/getting-started' },
      { label: 'Playground', to: '/playground' },
      { label: 'API reference', to: '/api/props' },
      { label: 'Theming', to: '/theming' },
      { label: 'Recipes', to: '/recipes' },
    ],
  },
  {
    title: 'Community',
    links: [
      { label: 'GitHub', href: GITHUB_URL },
      { label: 'Issues', href: `${GITHUB_URL}/issues` },
      { label: 'Discussions', href: `${GITHUB_URL}/discussions` },
      { label: 'Contributing', to: '/contributing' },
      { label: 'Changelog', to: '/changelog' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Priority support', href: CONTACT_URL },
      { label: 'Sponsor on GitHub', href: SPONSOR_URL },
      { label: 'Buy me a coffee', href: BMC_URL },
      { label: 'npm package', href: NPM_URL },
    ],
  },
];

const iconLink = 'flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-line hover:bg-hover';

@Component({
  selector: 'gw-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BrandLogo, Icon],
  template: `
    <footer class="relative mt-24 overflow-hidden border-t border-line">
      <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 -top-px mx-auto h-px max-w-3xl bg-[image:var(--gw-gradient-primary)] opacity-70"></div>
      <div class="mx-auto grid max-w-[90rem] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div class="max-w-xs">
          <gw-brand-logo />
          <p class="mt-4 text-sm leading-relaxed text-fg-muted">The fast, flexible Angular data grid. Free and open source under the MIT license.</p>
          <div class="mt-5 flex items-center gap-2">
            <a [href]="github" target="_blank" rel="noreferrer" aria-label="GitHub repository" [class]="iconLink + ' text-heading'"><gw-icon name="github" /></a>
            <a [href]="npm" target="_blank" rel="noreferrer" aria-label="npm package" [class]="iconLink + ' text-heading'"><gw-icon name="npm" /></a>
            <a [href]="sponsor" target="_blank" rel="noreferrer" aria-label="Sponsor on GitHub" [class]="iconLink + ' text-gw-blue-700 dark:text-gw-mint-400'"><gw-icon name="heart" /></a>
            <a [href]="bmc" target="_blank" rel="noreferrer" aria-label="Buy me a coffee" [class]="iconLink + ' text-heading'"><gw-icon name="coffee" /></a>
          </div>
        </div>
        @for (col of columns; track col.title) {
          <nav [attr.aria-label]="col.title">
            <h2 class="text-sm font-bold">{{ col.title }}</h2>
            <ul class="mt-4 space-y-2.5">
              @for (l of col.links; track l.label) {
                <li>
                  @if (l.to) {
                    <a [routerLink]="l.to" class="text-sm text-fg-muted transition-colors hover:text-heading">{{ l.label }}</a>
                  } @else {
                    <a [href]="l.href" [attr.target]="l.href?.startsWith('mailto:') ? null : '_blank'" rel="noreferrer" class="text-sm text-fg-muted transition-colors hover:text-heading">{{ l.label }}</a>
                  }
                </li>
              }
            </ul>
          </nav>
        }
      </div>
      <div class="border-t border-line">
        <p class="mx-auto max-w-[90rem] px-4 py-6 text-xs text-fg-muted sm:px-6">© {{ year }} Norman Aranez · MIT License · v{{ version }}</p>
      </div>
    </footer>
  `,
})
export class SiteFooter {
  protected readonly columns = COLUMNS.map((c) => ({ ...c, links: c.links.filter((l) => !l.to || hasPage(l.to.slice(1))) }));
  protected readonly github = GITHUB_URL;
  protected readonly npm = NPM_URL;
  protected readonly sponsor = SPONSOR_URL;
  protected readonly bmc = BMC_URL;
  protected readonly iconLink = iconLink;
  protected readonly year = new Date().getFullYear();
  protected readonly version = LIB_VERSION;
}
