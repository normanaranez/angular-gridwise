import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { personColumns } from './columns';
import { fetchPeople, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// `fetchPage` receives the cursor, page size, sorting, filters and an AbortSignal.
// Sorting and filtering are sent to the "server"; the grid refetches from page 1.
@Component({
  selector: 'gw-ex-infinite-scroll',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [fetchPage]="fetchPage"
      [pageSize]="100" [loadMoreThreshold]="20" [getRowId]="getRowId" [height]="460" />
  `,
})
export class InfiniteScroll {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly fetchPage = fetchPeople;
  protected readonly getRowId = (r: Person) => r.id;
}
