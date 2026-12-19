import { computed, inject } from '@angular/core';
import { gridThemeFor } from '../brand/grid-theme';
import { DocsSettings } from '../settings/docs-settings';

/**
 * React's `ExampleFrame`: the docs theme preset, light/dark and direction for a landing-page grid. Bind it with
 * `gwDataGridTheme` in the same template as the grid: projected content doesn't see a wrapper's providers.
 */
export function injectFrame() {
  const settings = inject(DocsSettings);
  return {
    theme: computed(() => gridThemeFor(settings.themeName())),
    colorMode: settings.colorMode,
    dir: settings.dir,
  };
}
