import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridColumnDef } from '@gridwise/angular';
import { people, type Person } from './mock-api';

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', size: 130 },
  { accessorKey: 'lastName', header: 'Last name', size: 130 },
];
const data = people(50);

// The grid fills its container by default, even inside a flex row like this one; `width` sets it instead.
@Component({
  selector: 'gw-ex-grid-size',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex">
        <gw-data-grid aria-label="Fills the row" [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="220" />
      </div>
      <gw-data-grid aria-label="360 pixels wide" [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="220" [width]="360" />
    </div>
  `,
})
export class GridSize {
  protected readonly columns = columns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
}
