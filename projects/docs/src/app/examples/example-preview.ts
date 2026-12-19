import { ChangeDetectionStrategy, Component, computed, inject, input, type Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { DataGridThemeProvider } from '@gridwise/angular';
import { gridThemeFor } from '../brand/grid-theme';
import { DocsSettings } from '../settings/docs-settings';

/**
 * React's `ExampleFrame` around one example: the docs theme preset, light/dark and direction. Loaded with the example,
 * so the grid library stays out of the docs' initial bundle. The outlet sits in this template on purpose: projected
 * content takes its providers from where it is declared, so a theme provider wrapping `<ng-content>` would never reach
 * the grid.
 */
@Component({
  selector: 'gw-example-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet, DataGridThemeProvider],
  host: { class: 'block' },
  template: `
    <div gwDataGridTheme [theme]="theme()" [colorMode]="settings.colorMode()" [attr.dir]="settings.dir()">
      <ng-container *ngComponentOutlet="example()" />
    </div>
  `,
})
export class ExamplePreview {
  readonly example = input.required<Type<unknown>>();
  protected readonly settings = inject(DocsSettings);
  protected readonly theme = computed(() => gridThemeFor(this.settings.themeName()));
}
