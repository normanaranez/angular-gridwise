import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridColumnDef, type GridConfig } from '@gridwise/angular';
import { currency, people, type Person } from './mock-api';

const data = people(200);
const usd = currency();

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'salary', header: 'Salary', meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  // Locked: no "Rename column" in its menu.
  { accessorKey: 'status', header: 'Status', size: 120, meta: { renamable: false } },
];

@Component({
  selector: 'gw-ex-column-renaming',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="400" [columnRenaming]="true"
      [initialConfig]="initialConfig" />
  `,
})
export class ColumnRenaming {
  protected readonly columns = columns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly initialConfig: Partial<GridConfig> = { columnLabels: { department: 'Team' } };
}
