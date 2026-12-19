import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridColumnDef } from '@gridwise/angular';
import { allSidebarTabs, allToolbarControls } from './toolbar';

interface Employee {
  id: string;
  name: string;
  team: string;
  salary: number;
}

const columns: GridColumnDef<Employee>[] = [
  { accessorKey: 'name', header: 'Name' },
  {
    accessorKey: 'team',
    header: 'Team',
    meta: { filterType: 'set' },
  },
  {
    accessorKey: 'salary',
    header: 'Salary',
    meta: { dataType: 'number' },
  },
];

const rows: Employee[] = [
  { id: '1', name: 'Ada Lovelace', team: 'Research', salary: 182000 },
  { id: '2', name: 'Grace Hopper', team: 'Platform', salary: 176000 },
  { id: '3', name: 'Alan Turing', team: 'Research', salary: 171000 },
  { id: '4', name: 'Katherine Johnson', team: 'Data', salary: 168000 },
  { id: '5', name: 'Edsger Dijkstra', team: 'Platform', salary: 159000 },
  { id: '6', name: 'Barbara Liskov', team: 'Data', salary: 174000 },
];

@Component({
  selector: 'gw-ex-quick-start',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid
      [toolbarControls]="toolbarControls"
      [sidebar]="sidebar"
      [columns]="columns"
      [data]="rows"
      [getRowId]="getRowId"
      selectionMode="multiple"
      [checkboxSelection]="true"
      [height]="420"
    />
  `,
})
export class QuickStart {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly rows = rows;
  protected readonly getRowId = (row: Employee) => row.id;
}
