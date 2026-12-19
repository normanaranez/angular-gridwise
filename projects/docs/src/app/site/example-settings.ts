import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { DocsSettings, THEME_NAMES, type DocsThemeName } from '../settings/docs-settings';

const label = (t: DocsThemeName) =>
  t === 'gridwise' ? 'GridWise' : t === 'antd' ? 'Ant Design' : t === 'shadcn' ? 'shadcn/ui' : t[0]!.toUpperCase() + t.slice(1);

const control = 'h-9 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm text-heading transition-colors hover:bg-hover';

/** Grid theme preset and text direction for every example on the site. */
@Component({
  selector: 'gw-example-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex items-center gap-2' },
  template: `
    <label class="flex items-center gap-2 text-sm">
      <span [class]="showLabel() ? 'text-fg-muted' : 'sr-only'">Grid theme</span>
      <select aria-label="Grid theme for examples" [class]="control" (change)="pick($event)">
        @for (t of themes; track t) {
          <option [value]="t" [selected]="t === settings.themeName()">{{ label(t) }}</option>
        }
      </select>
    </label>
    <button
      type="button"
      [attr.aria-pressed]="settings.dir() === 'rtl'"
      aria-label="Right-to-left examples"
      title="Show examples right-to-left"
      (click)="settings.dir.set(settings.dir() === 'rtl' ? 'ltr' : 'rtl')"
      [class]="control + ' font-mono text-xs'"
    >{{ settings.dir().toUpperCase() }}</button>
  `,
})
export class ExampleSettings {
  readonly showLabel = input(false);
  protected readonly settings = inject(DocsSettings);
  protected readonly themes = THEME_NAMES;
  protected readonly label = label;
  protected readonly control = control;

  protected pick(event: Event): void {
    this.settings.themeName.set((event.target as HTMLSelectElement).value as DocsThemeName);
  }
}
