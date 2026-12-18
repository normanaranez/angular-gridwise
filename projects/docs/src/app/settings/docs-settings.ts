import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';

export type ColorPreference = 'system' | 'light' | 'dark';
export type ColorMode = 'light' | 'dark';

const MODES: readonly ColorPreference[] = ['system', 'light', 'dark'];

/**
 * Docs-wide settings. Same storage key and rule as the inline script in index.html, so the app agrees with the first
 * paint. (The grid theme preset and text direction for examples join in Phase 4, with the examples.)
 */
@Injectable({ providedIn: 'root' })
export class DocsSettings {
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView;
  private readonly media = this.window?.matchMedia?.('(prefers-color-scheme: dark)');

  readonly colorPreference = signal<ColorPreference>(this.stored('mode', MODES, 'system'));
  private readonly systemDark = signal(!!this.media?.matches);
  /** The mode in effect right now. */
  readonly colorMode = computed<ColorMode>(() => {
    const pref = this.colorPreference();
    return pref === 'system' ? (this.systemDark() ? 'dark' : 'light') : pref;
  });

  constructor() {
    this.media?.addEventListener('change', (e) => this.systemDark.set(e.matches));
    effect(() => this.window?.localStorage.setItem('docs:mode', this.colorPreference()));
    effect(() => this.document.documentElement.classList.toggle('dark', this.colorMode() === 'dark'));
  }

  private stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
    const v = this.window?.localStorage.getItem(`docs:${key}`) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  }
}
