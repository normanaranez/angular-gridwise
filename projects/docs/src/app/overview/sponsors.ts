import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SPONSOR_URL } from '../brand/links';
import { SPONSOR_TIERS } from '../brand/sponsors';
import { Icon } from '../site/icon';
import { Reveal } from './reveal';

const slot = {
  lg: 'h-32 min-w-64 text-lg',
  md: 'h-24 min-w-48 text-base',
  sm: 'h-16 min-w-36 text-sm',
} as const;

/** Sponsor tiers on the home page. Empty tiers invite sponsors instead of showing logos. */
@Component({
  selector: 'gw-sponsors',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Reveal],
  template: `
    <section class="ov-section" aria-labelledby="sponsors">
      <div class="ov-container">
        <div gwReveal class="mx-auto max-w-2xl text-center">
          <p class="ov-eyebrow">Backed by</p>
          <h2 id="sponsors" class="ov-h2 mt-3">Sponsors</h2>
          <p class="ov-lead mt-4">Sponsors keep GridWise free, maintained and moving forward. Your logo could be the first one here.</p>
        </div>
        <div class="mt-12 flex flex-col gap-12">
          @for (tier of tiers; track tier.name; let n = $index) {
            <div gwReveal [revealDelay]="n">
              <div role="group" [attr.aria-labelledby]="'sponsor-tier-' + tier.name.toLowerCase()" class="flex flex-col items-center gap-4">
                <h3 [id]="'sponsor-tier-' + tier.name.toLowerCase()" class="text-xs font-semibold tracking-[0.16em] text-fg-muted uppercase">{{ tier.name }}</h3>
                <ul class="flex flex-wrap justify-center gap-3">
                  @for (s of tier.sponsors; track s.name) {
                    <li>
                      <a [href]="s.url" target="_blank" rel="noreferrer" [class]="'gw-card flex items-center justify-center px-6 font-semibold text-heading ' + slot[tier.size]">
                        @if (s.logo) {
                          <img [src]="s.logo" [alt]="s.name" class="max-h-[60%] max-w-full" loading="lazy" />
                        } @else {
                          {{ s.name }}
                        }
                      </a>
                    </li>
                  }
                  <li>
                    <a
                      [href]="sponsorUrl"
                      target="_blank"
                      rel="noreferrer"
                      [class]="
                        'group flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line-strong px-6 text-fg-muted transition-colors hover:border-link hover:text-link ' +
                        slot[tier.size]
                      "
                    >
                      <span class="flex items-center gap-2 font-semibold"
                        ><span class="text-gw-blue-700 transition-transform group-hover:scale-110 dark:text-gw-mint-400"><gw-icon name="heart" /></span>Become a {{ tier.one }}</span
                      >
                      @if (tier.sponsors.length === 0 && tier.size !== 'sm') {
                        <span aria-hidden="true" class="text-xs">Your logo here</span>
                      }
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          }
        </div>
      </div>
    </section>
  `,
})
export class Sponsors {
  protected readonly tiers = SPONSOR_TIERS;
  protected readonly slot = slot;
  protected readonly sponsorUrl = SPONSOR_URL;
}
