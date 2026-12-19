import { en, type GridLocale } from './locales/en';

/** Merges partial overrides over English so new strings never render blank. */
export function mergeLocale(overrides?: Partial<GridLocale>, base: GridLocale = en): GridLocale {
  if (!overrides) return base;
  return {
    ...base,
    ...overrides,
    shortcutLabels: { ...base.shortcutLabels, ...overrides.shortcutLabels },
  };
}
