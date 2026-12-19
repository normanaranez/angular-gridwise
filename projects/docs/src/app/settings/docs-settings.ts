import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';
import type { ThemeName } from '@gridwise/angular';

export type DocsThemeName = ThemeName | 'gridwise';
/**
 * The brand theme, then the library presets in `themes` order. Listed, not read from `themes`: importing the library
 * here would put it in the docs' initial bundle (`docs-settings.spec.ts` keeps the list in step).
 */
export const THEME_NAMES: readonly DocsThemeName[] = ['gridwise', 'default', 'material', 'antd', 'bootstrap', 'chakra', 'shadcn'];

export type ColorPreference = 'system' | 'light' | 'dark';
export type ColorMode = 'light' | 'dark';

const MODES: readonly ColorPreference[] = ['system', 'light', 'dark'];

/**
 * Docs-wide settings. Same storage key and rule as the inline script in index.html, so the app agrees with the first
 * paint. Also the grid theme preset and text direction every example uses.
 */
@Injectable({ providedIn: 'root' })
export class DocsSettings {
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView;
  private readonly media = this.window?.matchMedia?.('(prefers-color-scheme: dark)');

  /** Grid theme preset for every example. */
  readonly themeName = signal<DocsThemeName>(this.stored('theme', THEME_NAMES, 'gridwise'));
  /** Text direction for every example (not stored, as in React). */
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly colorPreference = signal<ColorPreference>(this.stored('mode', MODES, 'system'));
  private readonly systemDark = signal(!!this.media?.matches);
  /** The mode in effect right now. */
  readonly colorMode = computed<ColorMode>(() => {
    const pref = this.colorPreference();
    return pref === 'system' ? (this.systemDark() ? 'dark' : 'light') : pref;
  });

  constructor() {
    this.media?.addEventListener('change', (e) => this.systemDark.set(e.matches));
    effect(() => this.window?.localStorage.setItem('docs:theme', this.themeName()));
    effect(() => this.window?.localStorage.setItem('docs:mode', this.colorPreference()));
    effect(() => this.document.documentElement.classList.toggle('dark', this.colorMode() === 'dark'));
  }

  private stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
    const v = this.window?.localStorage.getItem(`docs:${key}`) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  }
}
