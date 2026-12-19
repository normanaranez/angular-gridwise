import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type FetchPageParams } from '@gridwise/angular';
import { personColumns } from './columns';
import { fetchPeople, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// An offset-based API: turn the page number into an offset, so "Last page" can jump straight there.
// `totalCount` in the response gives the pager its "Page 3 of 12".
const fetchByPage = (params: FetchPageParams) => fetchPeople({ ...params, pageParam: params.pageIndex * params.pageSize });

@Component({
  selector: 'gw-ex-server-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [fetchPage]="fetchPage" [getRowId]="getRowId" [height]="460" [pagination]="true"
      [pageSize]="50" [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class ServerPagination {
  protected readonly columns = personColumns;
  protected readonly fetchPage = fetchByPage;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
