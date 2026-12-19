import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridColumnDef } from '@gridwise/angular';
import { currency, people, type Person } from './mock-api';

const data = people(300);
const usd = currency();

// The columns fill the grid's width and follow it when the window resizes.
// Age never grows past 90px, and Status keeps its 120px.
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'age', header: 'Age', size: 70, maxSize: 90, meta: { dataType: 'number' } },
  { accessorKey: 'salary', header: 'Salary', meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  { accessorKey: 'status', header: 'Status', size: 120, meta: { fit: false } },
];

@Component({
  selector: 'gw-ex-fit-columns',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `<gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="400" [fitColumns]="true" />`,
})
export class FitColumns {
  protected readonly columns = columns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
}
