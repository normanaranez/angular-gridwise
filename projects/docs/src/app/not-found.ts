import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'gw-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>Page not found.</p>`,
})
export class NotFound {}
