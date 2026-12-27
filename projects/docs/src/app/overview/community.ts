import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BMC_URL, CONTACT_URL, GITHUB_URL, SPONSOR_URL } from '../brand/links';
import { Icon } from '../site/icon';
import { Reveal } from './reveal';

@Component({
  selector: 'gw-community',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, Reveal],
  template: `
    <section class="ov-section" aria-labelledby="community">
      <div class="ov-container">
        <div gwReveal class="relative overflow-hidden rounded-[1.75rem] border border-line p-8 sm:p-12 dark:bg-[image:var(--gw-gradient-card)]">
          <div aria-hidden="true" class="pointer-events-none absolute -end-24 -top-24 size-96 rounded-full bg-gw-blue-500/15 blur-3xl"></div>
          <div aria-hidden="true" class="pointer-events-none absolute -bottom-32 start-10 size-80 rounded-full bg-gw-mint-500/10 blur-3xl"></div>
          <div class="relative grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <p class="ov-eyebrow">Open source</p>
              <h2 id="community" class="ov-h2 mt-3">Built in the open. <span class="gw-gradient-text">Kept alive by you.</span></h2>
              <p class="ov-lead mt-4 max-w-xl">
                GridWise is free and MIT licensed. Stars, issues, pull requests and sponsorships all help keep it maintained and growing.
              </p>
              <div class="mt-8 flex flex-wrap gap-3">
                <a [href]="githubUrl" target="_blank" rel="noreferrer" class="ov-btn ov-btn-secondary"><gw-icon name="github" /> Star on GitHub</a>
                <a routerLink="/contributing" class="ov-btn ov-btn-secondary">Contribute</a>
              </div>
            </div>
            <div class="grid gap-3 sm:grid-cols-[1fr_auto]">
              <div class="flex flex-col gap-3">
                <a [href]="sponsorUrl" target="_blank" rel="noreferrer" class="ov-btn gw-btn-primary h-14 justify-start px-5"><gw-icon name="heart" /> Sponsor on GitHub</a>
                <a [href]="bmcUrl" target="_blank" rel="noreferrer" class="ov-btn ov-btn-secondary h-14 justify-start px-5"><gw-icon name="coffee" /> Buy me a coffee</a>
              </div>
              <a [href]="bmcUrl" target="_blank" rel="noreferrer" class="hidden rounded-2xl border border-line bg-white p-2 sm:block" aria-label="Buy me a coffee (QR code)">
                <img src="brand/bmc-qr.png" alt="" width="112" height="112" loading="lazy" class="size-28" />
              </a>
            </div>
          </div>
          <div class="relative mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-8">
            <div>
              <p class="font-bold text-heading">Need priority support or a custom feature?</p>
              <p class="mt-1 text-sm break-words text-fg-muted">Tell me what you need and by when.</p>
            </div>
            <a [href]="contactUrl" class="ov-btn ov-btn-secondary"><gw-icon name="mail" /> Contact me</a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class Community {
  protected readonly githubUrl = GITHUB_URL;
  protected readonly sponsorUrl = SPONSOR_URL;
  protected readonly bmcUrl = BMC_URL;
  protected readonly contactUrl = CONTACT_URL;
}
