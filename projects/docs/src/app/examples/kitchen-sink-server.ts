import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, localStorageAdapter } from '@gridwise/angular';
import { groupedPersonColumns } from './columns';
import { fetchAllPeople, fetchPeople, getFilterOptions, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const storage = localStorageAdapter('docs');

// Server data: 100k rows from a paged "server" with infinite scroll. Sorting, filtering,
// set-filter options and "export all" go to the server; the grid loads pages as you scroll.
@Component({
  selector: 'gw-ex-kitchen-sink-server',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid
      [toolbarControls]="toolbarControls"
      [sidebar]="sidebar"
      aria-label="Employees"
      [columns]="columns"
      [fetchPage]="fetchPage"
      [fetchAllForExport]="fetchAllForExport"
      [getFilterOptions]="getFilterOptions"
      [getRowId]="getRowId"
      [height]="560"
      selectionMode="multiple"
      [checkboxSelection]="true"
      [cellSelection]="true"
      [floatingFilters]="true"
      [storage]="storage"
      storageKey="kitchen-sink-server"
      [initialConfig]="initialConfig"
    />
  `,
})
export class KitchenSinkServer {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = groupedPersonColumns;
  protected readonly fetchPage = fetchPeople;
  protected readonly fetchAllForExport = fetchAllPeople;
  protected readonly getFilterOptions = getFilterOptions;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly storage = storage;
  protected readonly initialConfig = { columnPinning: { left: ['name'], right: [] } };
}
