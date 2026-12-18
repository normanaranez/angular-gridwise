import { ChangeDetectionStrategy, Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import type { Density, ToolbarControls } from '../../types';
import { injectGridUi } from '../GridContext';
import { Icon } from '../Icons';
import { GlobalSearch } from '../../features/filter/GlobalSearch';
import { ExportMenu } from '../../features/export/ExportMenu';
import { Popover } from '../Menu/Popover';
import { ViewsPanel } from '../Sidebar/ViewsPanel';

const iconBtn =
  'inline-flex h-8 items-center gap-1.5 rounded-dg px-2 text-dg-text hover:bg-dg-hover disabled:opacity-40 aria-pressed:bg-dg-hover aria-expanded:bg-dg-hover';

const DEFAULT_CONTROLS: Required<Omit<ToolbarControls, 'sidebarToggle'>> = {
  search: true,
  undoRedo: false,
  density: false,
  export: false,
  shortcuts: false,
};

/** Search, views, undo/redo, density, export and shortcuts. */
@Component({
  selector: 'gw-toolbar',
  imports: [Icon, GlobalSearch, ExportMenu, Popover, ViewsPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div #toolbarEl role="toolbar" [attr.aria-label]="t().grid" [class]="'flex flex-wrap items-center gap-1 border-b border-dg-border p-2 ' + (ui.classNames().toolbar ?? '')">
      @if (c().search) {
        <gw-global-search />
      }
      <div class="flex-1"></div>
      @if (viewsEnabled()) {
        <button #viewsEl type="button" [class]="iconBtn" aria-haspopup="dialog" [attr.aria-expanded]="viewsOpen()" (click)="viewsOpen.set(!viewsOpen())">
          <svg gwIcon="views"></svg>
          <span class="max-w-40 truncate">{{ ui.grid.views.activeView?.name ?? t().views }}</span>
          @if (ui.grid.views.activeView && ui.grid.views.modified) {
            <span class="size-2 rounded-full bg-dg-accent" [attr.aria-label]="t().viewModified"></span>
          }
        </button>
        <gw-popover [open]="viewsOpen()" [anchor]="viewsBtn()?.nativeElement" [container]="ui.portal() ?? null" (closed)="viewsOpen.set(false)" [label]="t().views" placement="bottom-end">
          <div class="w-80">
            <gw-views-panel (applied)="viewsOpen.set(false)" />
          </div>
        </gw-popover>
      }
      @if (c().undoRedo) {
        <button type="button" [class]="iconBtn" [attr.aria-label]="t().undo" [title]="title(t().undo, 'undo')" [disabled]="!ui.grid.history.canUndo" (click)="ui.grid.history.undo()">
          <svg gwIcon="undo"></svg>
        </button>
        <button type="button" [class]="iconBtn" [attr.aria-label]="t().redo" [title]="title(t().redo, 'redo')" [disabled]="!ui.grid.history.canRedo" (click)="ui.grid.history.redo()">
          <svg gwIcon="redo"></svg>
        </button>
      }
      @if (c().density) {
        <select
          [attr.aria-label]="t().density"
          class="h-8 rounded-dg border border-dg-input-border bg-dg-input px-2"
          (change)="ui.grid.actions.setDensity($any($event.target).value)"
        >
          @for (d of densities; track d[0]) {
            <option [value]="d[0]" [selected]="(ui.grid.config.density ?? 'standard') === d[0]">{{ t()[d[1]] }}</option>
          }
        </select>
      }
      @if (c().export) {
        <button
          #exportEl
          type="button"
          [class]="iconBtn"
          aria-haspopup="dialog"
          [attr.aria-expanded]="ui.exportMenuOpen()"
          [title]="title(t().export, 'export')"
          (click)="ui.exportMenuOpen.set(!ui.exportMenuOpen())"
        >
          <svg gwIcon="download"></svg>
          <span>{{ t().export }}</span>
        </button>
      }
      <!-- The export shortcut opens the menu even when its button is hidden; it then hangs off the toolbar. -->
      <gw-export-menu [anchor]="exportBtn()?.nativeElement ?? bar()?.nativeElement" [open]="ui.exportMenuOpen()" (closed)="ui.exportMenuOpen.set(false)" />
      @if (c().shortcuts) {
        <button type="button" [class]="iconBtn" [attr.aria-label]="t().shortcuts" [title]="title(t().shortcuts, 'help')" (click)="ui.openShortcuts()">
          <svg gwIcon="keyboard"></svg>
        </button>
      }
    </div>
  `,
})
export class Toolbar {
  protected readonly ui = injectGridUi();
  readonly controls = input<ToolbarControls | undefined>();
  readonly viewsEnabled = input(false);
  protected readonly iconBtn = iconBtn;
  protected readonly c = computed(() => ({ ...DEFAULT_CONTROLS, ...this.controls() }));
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly bar = viewChild<ElementRef<HTMLElement>>('toolbarEl');
  protected readonly viewsBtn = viewChild<ElementRef<HTMLElement>>('viewsEl');
  protected readonly viewsOpen = signal(false);
  protected readonly exportBtn = viewChild<ElementRef<HTMLElement>>('exportEl');
  protected readonly densities = [
    ['compact', 'densityCompact'],
    ['standard', 'densityStandard'],
    ['comfortable', 'densityComfortable'],
  ] as const satisfies readonly (readonly [Density, string])[];

  protected title(label: string, action: string): string {
    const k = this.ui.formatHotkey(action);
    return k ? `${label} (${k})` : label;
  }
}
