import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Phase 1 placeholder: proves the example pipeline until the grid examples are ported. */
@Component({
  selector: 'gw-example-hello',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="text-sm text-fg-muted">Hello from the example registry</p>`,
})
export class Hello {}
