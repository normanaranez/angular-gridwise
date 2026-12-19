import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(500);

// Client data, one page at a time. The pager offers 10, 25, 50 or 100 rows per page.
@Component({
  selector: 'gw-ex-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="460" [pagination]="true"
      [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class Pagination {
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
