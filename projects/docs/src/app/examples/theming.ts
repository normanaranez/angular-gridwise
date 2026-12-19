import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, themes, type ColorMode, type Density, type ThemeName } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Six presets, light and dark modes, and three densities. Every preset is a
// set of tokens (CSS variables), so you can start from one and override a few.
@Component({
  selector: 'gw-ex-theming',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div>
      <div class="mb-2 flex flex-wrap gap-2">
        <select aria-label="Theme" [class]="select" (change)="name.set($any($event.target).value)">
          @for (t of themeNames; track t) {
            <option [selected]="name() === t">{{ t }}</option>
          }
        </select>
        <select aria-label="Mode" [class]="select" (change)="mode.set($any($event.target).value)">
          @for (m of modes; track m) {
            <option [selected]="mode() === m">{{ m }}</option>
          }
        </select>
        <select aria-label="Density" [class]="select" (change)="density.set($any($event.target).value)">
          @for (d of densities; track d) {
            <option [selected]="density() === d">{{ d }}</option>
          }
        </select>
      </div>
      <!-- A fresh grid per density, like React's key: density is part of the initial config. -->
      @for (d of [density()]; track d) {
        <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data" [getRowId]="getRowId"
          [height]="400" [theme]="themes[name()]" [colorMode]="mode()" [initialConfig]="{ density: d }" [checkboxSelection]="true"
          selectionMode="multiple" />
      }
    </div>
  `,
})
export class Theming {
  protected readonly select = 'rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900';
  protected readonly themes = themes;
  protected readonly themeNames = Object.keys(themes) as ThemeName[];
  protected readonly modes: ColorMode[] = ['light', 'dark'];
  protected readonly densities: Density[] = ['compact', 'standard', 'comfortable'];
  protected readonly name = signal<ThemeName>('material');
  protected readonly mode = signal<ColorMode>('light');
  protected readonly density = signal<Density>('standard');
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
}
