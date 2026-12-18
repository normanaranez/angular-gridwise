import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BMC_URL, SPONSOR_URL } from '../brand/links';
import { Icon } from './icon';

const pill =
  'group flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line px-3 text-sm font-medium text-heading transition-colors hover:bg-hover';
const icon = 'text-gw-blue-700 transition-transform group-hover:scale-110 dark:text-gw-mint-400';

/** Header link to GitHub Sponsors. The heart is mint (the logo's growth colour) in dark mode and blue in light mode. */
@Component({
  selector: 'gw-sponsor-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'contents' },
  template: `<a [href]="url" target="_blank" rel="noreferrer" [class]="pill"><span [class]="icon"><gw-icon name="heart" /></span>Sponsor</a>`,
})
export class SponsorButton {
  protected readonly url = SPONSOR_URL;
  protected readonly pill = pill;
  protected readonly icon = icon;
}

/** Header link to Buy Me a Coffee. The label shows on wide screens; narrower ones keep it for screen readers only. */
@Component({
  selector: 'gw-coffee-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'contents' },
  template: `
    <a [href]="url" target="_blank" rel="noreferrer" [class]="pill" title="Buy me a coffee">
      <span [class]="icon"><gw-icon name="coffee" /></span>
      <span class="sr-only xl:not-sr-only">Buy me a coffee</span>
    </a>
  `,
})
export class CoffeeButton {
  protected readonly url = BMC_URL;
  protected readonly pill = pill;
  protected readonly icon = icon;
}
