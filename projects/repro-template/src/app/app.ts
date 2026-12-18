import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CONFIG_VERSION } from '@gridwise/angular';

/**
 * Reduce this component to the smallest grid that shows the bug.
 * (Until the grid itself is ported, the template only proves the package installs and imports.)
 */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main style="padding: 24px; font-family: system-ui, sans-serif">
      <h1>GridWise for Angular</h1>
      <p>Config version {{ configVersion }}</p>
    </main>
  `,
})
export class App {
  protected readonly configVersion = CONFIG_VERSION;
}
