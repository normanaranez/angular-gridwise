import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridConfig } from '@gridwise/angular';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(200);

// Numbers align right by default. Header and cell alignment are independent:
// here "Email" cells are centred but its header stays left.
@Component({
  selector: 'gw-ex-alignment',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
      [getRowId]="getRowId" [height]="400" [initialConfig]="initialConfig" />
  `,
})
export class Alignment {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = groupedPersonColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly initialConfig: Partial<GridConfig> = { alignment: { email: { align: 'center' }, work: { headerAlign: 'left' } } };
}
