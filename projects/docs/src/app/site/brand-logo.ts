import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** The GridWise wordmark, linking home. Navy lettering in light mode, white lettering in dark mode. */
@Component({
  selector: 'gw-brand-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <a routerLink="/" aria-label="GridWise home" class="flex shrink-0 items-center rounded-md">
      <img src="brand/wordmark-light.png" alt="" width="136" height="28" class="h-7 w-auto dark:hidden" />
      <img src="brand/wordmark-dark.png" alt="" width="136" height="28" class="hidden h-7 w-auto dark:block" />
    </a>
  `,
})
export class BrandLogo {}
