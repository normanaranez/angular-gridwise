import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CURRENT_FRAMEWORK, FRAMEWORKS, frameworkCount, listNames } from '../brand/frameworks';
import { FrameworkIcon } from '../site/framework-icon';
import { Reveal } from './reveal';

/** "One grid, three frameworks": a card per framework with its package, install command, docs and repo. */
@Component({
  selector: 'gw-frameworks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Reveal, FrameworkIcon],
  template: `
    <section class="ov-section" aria-labelledby="frameworks">
      <div class="ov-container">
        <div gwReveal class="max-w-2xl">
          <p class="ov-eyebrow">Frameworks</p>
          <h2 id="frameworks" class="ov-h2 mt-3">One grid, {{ count }} frameworks</h2>
          <p class="ov-lead mt-4">
            GridWise is built natively for {{ names }} on the same TanStack core. The features, the config format and the docs match, so a
            team can switch frameworks without learning a new grid.
          </p>
        </div>
        <ul class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (f of frameworks; track f.id; let n = $index) {
            <li gwReveal [revealDelay]="n" class="flex flex-col gap-4 rounded-2xl border border-line bg-page p-6">
              <div class="flex items-center gap-3">
                <span class="flex size-11 items-center justify-center rounded-xl border border-line bg-surface">
                  <gw-framework-icon [id]="f.id" [size]="24" />
                </span>
                <div>
                  <h3 class="font-display text-lg font-bold text-heading">{{ f.name }}</h3>
                  <p class="font-mono text-xs text-fg-muted">{{ f.pkg }}</p>
                </div>
                @if (f.id === current) {
                  <span class="ms-auto rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold text-fg-muted">You're here</span>
                }
              </div>
              <code class="block overflow-x-auto rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2 font-mono text-xs text-heading">npm install {{ f.pkg }}</code>
              <div class="mt-auto flex flex-wrap gap-2">
                @if (f.id === current) {
                  <a routerLink="/getting-started" class="ov-btn ov-btn-secondary">{{ f.name }} docs</a>
                } @else {
                  <a [href]="f.docs + 'getting-started'" class="ov-btn ov-btn-secondary">{{ f.name }} docs</a>
                }
                <a [href]="f.repo" target="_blank" rel="noreferrer" class="ov-btn ov-btn-secondary" [attr.aria-label]="f.name + ' source on GitHub'">GitHub</a>
              </div>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
})
export class Frameworks {
  protected readonly frameworks = FRAMEWORKS;
  protected readonly current = CURRENT_FRAMEWORK;
  protected readonly count = frameworkCount;
  protected readonly names = listNames(FRAMEWORKS);
}
