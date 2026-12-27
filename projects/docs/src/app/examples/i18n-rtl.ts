import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, ar, type GridConfig } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// In RTL, pinned-left columns sit on the right edge, arrow keys are mirrored,
// and resize handles flip sides.
@Component({
  selector: 'gw-ex-i18n-rtl',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data" [getRowId]="getRowId"
      [height]="420" dir="rtl" [locale]="locale" [initialConfig]="initialConfig" />
  `,
})
export class I18nRtl {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly locale = ar;
  protected readonly initialConfig: Partial<GridConfig> = { columnPinning: { left: ['firstName'], right: [] } };
}
