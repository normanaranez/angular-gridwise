import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, themes, type ThemeOverrides } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Start from a preset and override a few tokens. Tokens are plain CSS values,
// so they can point at your own CSS variables.
const brand: ThemeOverrides = {
  base: themes.default,
  name: 'brand',
  light: { accent: '#7c3aed', headerBg: '#f5f3ff', rowSelected: '#ede9fe', rangeBg: 'rgb(124 58 237 / 0.12)', radius: '12px' },
  dark: { accent: '#a78bfa', headerBg: '#1e1b2e' },
  density: { standard: { rowHeight: 40 } },
};

@Component({
  selector: 'gw-ex-custom-theme',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="420" [theme]="theme" selectionMode="multiple"
      [checkboxSelection]="true" [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class CustomTheme {
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly theme = brand;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
