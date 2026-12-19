import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { injectGridInfiniteQuery } from '@gridwise/angular/angular-query';
import { personColumns } from './columns';
import { fetchPeople, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// With Angular Query the pages live in the query cache: leave the page and come
// back, and the rows are still there. (The app provides the client:
// `provideTanStackQuery(() => new QueryClient())` in its config.)
@Component({
  selector: 'gw-ex-infinite-react-query',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [dataSource]="people.dataSource()" (sortChange)="people.gridHandlers.sortChange($event)"
      (filterChange)="people.gridHandlers.filterChange($event)" [getRowId]="getRowId" [height]="460"
      [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class InfiniteReactQuery {
  protected readonly people = injectGridInfiniteQuery<Person>(() => ({
    queryKey: ['people'],
    fetchPage: fetchPeople,
    pageSize: 100,
    staleTime: 60_000,
  }));
  protected readonly columns = personColumns;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
