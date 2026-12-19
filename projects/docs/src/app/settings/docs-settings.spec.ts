import { themes } from '@gridwise/angular';
import { THEME_NAMES } from './docs-settings';

it('offers the brand theme, then every library preset in order', () => {
  expect(THEME_NAMES).toEqual(['gridwise', ...Object.keys(themes)]);
});
