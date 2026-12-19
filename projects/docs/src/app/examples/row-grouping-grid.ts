import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridColumnDef, type GridConfig } from '@gridwise/angular';
import { currency, people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const usd = currency();
const data = people(2000);

// `meta.aggregation` decides what group rows and the footer show for a column.
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', size: 140 },
  { accessorKey: 'lastName', header: 'Last name', size: 140 },
  { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
  { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'age', header: 'Age (avg)', size: 110, meta: { dataType: 'number', aggregation: 'avg', valueFormatter: (v) => Number(v).toFixed(1) } },
  {
    accessorKey: 'salary',
    header: 'Salary (sum)',
    size: 150,
    meta: { dataType: 'number', aggregation: 'sum', valueFormatter: (v) => usd.format(Number(v)) },
  },
];

// Drag a header into the bar above the grid, use a header menu's "Group by this column",
// or open the sidebar's Columns tab. Groups can be ticked to select every row inside them.
@Component({
  selector: 'gw-ex-row-grouping-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data" [getRowId]="getRowId"
      [height]="480" [showGroupPanel]="true" [showFooterTotals]="true" selectionMode="multiple" [checkboxSelection]="true"
      [initialConfig]="initialConfig" />
  `,
})
export class RowGroupingGrid {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly initialConfig: Partial<GridConfig> = { grouping: ['department'] };
}
