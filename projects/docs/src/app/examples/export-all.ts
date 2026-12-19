import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { personColumns } from './columns';
import { fetchAllPeople, fetchPeople, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// With infinite loading only some rows are in memory. "All rows" calls
// `fetchAllForExport`, shows progress and can be cancelled.
@Component({
  selector: 'gw-ex-export-all',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [fetchPage]="fetchPage"
      [fetchAllForExport]="fetchAllForExport" [getRowId]="getRowId" [height]="420" />
  `,
})
export class ExportAll {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly fetchPage = fetchPeople;
  protected readonly fetchAllForExport = fetchAllPeople;
  protected readonly getRowId = (r: Person) => r.id;
}
