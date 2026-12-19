import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Hero } from './hero';

/** The home page (React's `Overview`): every section is a live demo. Loaded lazily, so the grid stays out of the initial bundle. */
@Component({
  selector: 'gw-overview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Hero],
  host: { class: 'ov block' },
  template: `<gw-hero />`,
})
export class Overview {}
