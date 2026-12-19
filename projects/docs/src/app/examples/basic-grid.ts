import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridColumnDef } from '@gridwise/angular';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// Define columns once, outside the component, so they stay stable.
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'email', header: 'Email', size: 260 },
  { accessorKey: 'age', header: 'Age', size: 90, meta: { dataType: 'number' } },
  { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
  { accessorKey: 'city', header: 'City' },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

const data = people(500);

@Component({
  selector: 'gw-ex-basic-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="420"
      [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class BasicGrid {
  protected readonly columns = columns;
  protected readonly data = data;
  protected readonly getRowId = (row: Person) => row.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
