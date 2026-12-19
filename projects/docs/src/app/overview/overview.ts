import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Bento } from './bento';
import { CodeToResult } from './code-to-result';
import { Hero } from './hero';
import { PerfShowcase } from './perf-showcase';

/** The home page (React's `Overview`): every section is a live demo. Loaded lazily, so the grid stays out of the initial bundle. */
@Component({
  selector: 'gw-overview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Hero, Bento, PerfShowcase, CodeToResult],
  host: { class: 'ov block' },
  template: `
    <gw-hero />
    <gw-bento />
    <gw-perf-showcase />
    <gw-code-to-result />
  `,
})
export class Overview {}
