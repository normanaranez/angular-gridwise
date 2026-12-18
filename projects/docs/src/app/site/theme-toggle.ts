import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DocsSettings, type ColorPreference } from '../settings/docs-settings';
import { Icon, type IconName } from './icon';

const NEXT: Record<ColorPreference, ColorPreference> = { system: 'light', light: 'dark', dark: 'system' };
const ICON: Record<ColorPreference, IconName> = { system: 'monitor', light: 'sun', dark: 'moon' };

/** Cycles system → light → dark. The name says the current choice, so screen readers hear the state. */
@Component({
  selector: 'gw-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <button
      type="button"
      [attr.aria-label]="'Color theme: ' + pref()"
      [title]="'Theme: ' + pref() + ' (click for ' + next() + ')'"
      (click)="settings.colorPreference.set(next())"
      class="flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-line text-heading transition-colors hover:bg-hover"
    >
      <gw-icon [name]="icon()" />
    </button>
  `,
})
export class ThemeToggle {
  protected readonly settings = inject(DocsSettings);
  protected readonly pref = this.settings.colorPreference;
  protected readonly next = computed(() => NEXT[this.pref()]);
  protected readonly icon = computed(() => ICON[this.pref()]);
}
