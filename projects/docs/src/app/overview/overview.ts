import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Bento } from './bento';
import { CodeToResult } from './code-to-result';
import { Community } from './community';
import { Comparison } from './comparison';
import { FeatureTour } from './feature-tour';
import { Features } from './features';
import { Frameworks } from './frameworks';
import { Hero } from './hero';
import { LazyMount } from './lazy-mount';
import { PerfShowcase } from './perf-showcase';
import { Reveal } from './reveal';
import { Sponsors } from './sponsors';
import { StyledShowcase } from './styled-showcase';

/** The home page (React's `Overview`): every section is a live demo. Loaded lazily, so the grid stays out of the initial bundle. */
@Component({
  selector: 'gw-overview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Hero, Bento, PerfShowcase, CodeToResult, Comparison, Frameworks, Features, Sponsors, Community, LazyMount, Reveal, StyledShowcase, FeatureTour],
  host: { class: 'ov block' },
  template: `
    <gw-hero />
    <gw-bento />
    <gw-perf-showcase />
    <gw-code-to-result />

    <section class="ov-section" aria-labelledby="style-it">
      <div class="ov-container">
        <div gwReveal class="mx-auto max-w-2xl text-center">
          <p class="ov-eyebrow">Theming</p>
          <h2 id="style-it" class="ov-h2 mt-3">Make it look like <span class="gw-gradient-text">your product</span></h2>
          <p class="ov-lead mt-4">
            These two grids are the same component as the one at the top. Only theme tokens and cell renderers change, and both live in
            your code, not in the library.
          </p>
        </div>
        <div class="mt-12">
          <gw-lazy-mount [height]="500" label="styled grids"><ng-template><gw-styled-showcase /></ng-template></gw-lazy-mount>
        </div>
      </div>
    </section>

    <gw-comparison />
    <gw-frameworks />
    <gw-features />

    <section class="ov-section pt-0" aria-labelledby="everything">
      <div class="ov-container">
        <div gwReveal class="max-w-2xl">
          <h2 id="everything" class="ov-h2">Everything switched on</h2>
          <p class="ov-lead mt-4">
            Try every feature here, without opening the docs. The first grid groups rows, edits cells, fills ranges and saves views; the
            other tabs show tree data with row drag, master-detail and 100,000 rows from a server. Open the code to see the inputs.
          </p>
        </div>
        <gw-lazy-mount [height]="680" label="feature tour"><ng-template><gw-feature-tour /></ng-template></gw-lazy-mount>
      </div>
    </section>

    <gw-sponsors />
    <gw-community />
  `,
})
export class Overview {}
