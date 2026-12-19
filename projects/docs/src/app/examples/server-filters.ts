import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { personColumns } from './columns';
import { fetchPeople, getFilterOptions, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// With `fetchPage`, filtering and sorting are manual: the grid sends them to the
// server. Set filters load their options from the server too.
@Component({
  selector: 'gw-ex-server-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [fetchPage]="fetchPage"
      [getFilterOptions]="getFilterOptions" [getRowId]="getRowId" [height]="460" [floatingFilters]="true" />
  `,
})
export class ServerFilters {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly fetchPage = fetchPeople;
  protected readonly getFilterOptions = getFilterOptions;
  protected readonly getRowId = (r: Person) => r.id;
}
