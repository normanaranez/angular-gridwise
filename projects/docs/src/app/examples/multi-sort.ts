import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridConfig } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(1000);

// Click a header to sort; Shift+click (or Shift+Enter) adds a secondary sort.
// The small numbers next to the arrows show the sort order.
@Component({
  selector: 'gw-ex-multi-sort',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
      [getRowId]="getRowId" [height]="420" [initialConfig]="initialConfig" />
  `,
})
export class MultiSort {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly initialConfig: Partial<GridConfig> = {
    sorting: [
      { id: 'department', desc: false },
      { id: 'salary', desc: true },
    ],
  };
}
