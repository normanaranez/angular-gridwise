import { computed, Directive, ElementRef, inject, InjectionToken, input, signal, type Provider, type Signal } from '@angular/core';
import type { ColorMode, Density } from '../types';
import type { ThemeInput } from '@gridwise/core';

export interface ThemeContextValue {
  theme?: ThemeInput;
  colorMode?: ColorMode;
  density?: Density;
}

/** @internal The theme the nearest provider gives the grids below it. */
export const DATAGRID_THEME = new InjectionToken<Signal<ThemeContextValue>>('DATAGRID_THEME');

/** Only the values that are set, like React's provider (so `toEqual` and spreads see no `undefined` keys). */
function definedOnly(value: ThemeContextValue): ThemeContextValue {
  const out: ThemeContextValue = {};
  if (value.theme) out.theme = value.theme;
  if (value.colorMode) out.colorMode = value.colorMode;
  if (value.density) out.density = value.density;
  return out;
}

/**
 * Applies a theme to every `DataGrid` below it. A grid's own `theme` input wins.
 *
 * @example
 * <gw-data-grid-theme [theme]="themes.material" colorMode="dark">
 *   <gw-data-grid … />
 * </gw-data-grid-theme>
 */
@Directive({
  selector: 'gw-data-grid-theme, [gwDataGridTheme]',
  providers: [{ provide: DATAGRID_THEME, useFactory: () => inject(DataGridThemeProvider).value }],
  // Only the element stands in for React's DOM-less provider; the attribute form keeps its element's own box.
  host: { '[style.display]': 'isElement ? "contents" : null' },
})
export class DataGridThemeProvider {
  protected readonly isElement = inject<ElementRef<Element>>(ElementRef).nativeElement.localName === 'gw-data-grid-theme';
  readonly theme = input<ThemeInput>();
  readonly colorMode = input<ColorMode>();
  readonly density = input<Density>();
  /** @internal */
  readonly value = computed(() => definedOnly({ theme: this.theme(), colorMode: this.colorMode(), density: this.density() }));
}

/** Sets the theme for every `DataGrid` created by this injector (an app, a route or a component's `providers`). */
export function provideDataGridTheme(value: ThemeContextValue): Provider {
  return { provide: DATAGRID_THEME, useValue: signal(definedOnly(value)).asReadonly() };
}

const EMPTY = signal<ThemeContextValue>({}).asReadonly();

/** @internal The nearest theme provider's value (React's `useThemeContext`); empty without one. */
export function injectThemeContext(): Signal<ThemeContextValue> {
  return inject(DATAGRID_THEME, { optional: true }) ?? EMPTY;
}
