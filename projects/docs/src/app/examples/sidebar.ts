import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridConfig, type SidebarOptions } from '@gridwise/angular';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mock-api';
import { allToolbarControls } from './toolbar';

const data = people(300);

// The sidebar lists every column as a tree: show/hide, search, pin, align,
// and drag to reorder with the same rules as the headers.
@Component({
  selector: 'gw-ex-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [columns]="columns" [data]="data" [getRowId]="getRowId"
      [height]="460" [sidebar]="sidebar" [initialConfig]="initialConfig" />
  `,
})
export class Sidebar {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly columns = groupedPersonColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly sidebar: SidebarOptions = { position: 'right', columns: true, filters: true, views: true, defaultTab: 'columns' };
  protected readonly initialConfig: Partial<GridConfig> = { sidebarOpen: true };
}
