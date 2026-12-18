/**
 * @gridwise/angular — an AG Grid-style data grid for Angular.
 *
 * Main entry: the `DataGrid` component, theming, locales, storage adapters and
 * every public type. Import `@gridwise/angular/styles.css` once in your app.
 */
export { themes, defaultTheme, materialTheme, antdTheme, bootstrapTheme, chakraTheme, shadcnTheme } from './theme/presets';
export type { ThemeName } from './theme/presets';
export { defaultDensity } from './theme/tokens';
export type { GridTokens, DensityTokens, ThemeOverrides } from './theme/tokens';

export { en } from './features/i18n/locales/en';

export { CONFIG_VERSION, configsEqual } from './features/persistence/config';

export type {
  TextFilterValue,
  NumberFilterValue,
  DateFilterValue,
  SetFilterValue,
  ColumnFilterValue,
} from './features/filter/filterFns';
export { matchFilter } from './features/filter/filterFns';

export type * from './types';
