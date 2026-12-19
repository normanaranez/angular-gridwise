import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridColumnDef, type GridConfig } from '@gridwise/angular';
import { currency, fetchPeople, mockFetchGroups, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const usd = currency();

// On the server, a group row shows the `aggregates` its `fetchGroups` result carries,
// keyed by column id. Here the "server" sends `salary` (sum) and `age` (avg).
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', size: 140 },
  { accessorKey: 'lastName', header: 'Last name', size: 140 },
  { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
  { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'age', header: 'Age (avg)', size: 110, meta: { dataType: 'number', aggregation: 'avg', valueFormatter: (v) => Number(v).toFixed(1) } },
  {
    accessorKey: 'salary',
    header: 'Salary (sum)',
    size: 150,
    meta: { dataType: 'number', aggregation: 'sum', valueFormatter: (v) => usd.format(Number(v)) },
  },
];

// 100,000 rows that never reach the browser at once: each level of groups is one
// `fetchGroups` request, and a group's rows load through `fetchPage` when it opens.
@Component({
  selector: 'gw-ex-server-grouping-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [fetchPage]="fetchPage"
      [fetchGroups]="fetchGroups" [getRowId]="getRowId" [height]="480" [showGroupPanel]="true" [showFooterTotals]="true"
      [groupDefaultExpanded]="1" [initialConfig]="initialConfig" />
  `,
})
export class ServerGroupingGrid {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly fetchPage = fetchPeople;
  protected readonly fetchGroups = mockFetchGroups;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly initialConfig: Partial<GridConfig> = { grouping: ['country', 'department'] };
}
