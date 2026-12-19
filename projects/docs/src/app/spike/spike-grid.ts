// Test page for the grid's browser-only behaviour (e2e/header-drag.spec.ts): a grouped-column grid with the sidebar
// open. Not linked from the docs navigation.
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, type GridColumnDef } from '@gridwise/angular';

interface Person {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  city: string;
  joined: string;
}

const cities = ['Berlin', 'Tokyo', 'Lima', 'Oslo'];

@Component({
  selector: 'gw-spike-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div style="padding: 24px">
      <gw-data-grid
        aria-label="People"
        [columns]="columns"
        [data]="data"
        [getRowId]="getRowId"
        [initialConfig]="{ sidebarOpen: true }"
        height="420px"
        (columnOrderChange)="order.set($event.columnOrder.join(','))"
      />
      <output data-testid="order">{{ order() }}</output>
    </div>
  `,
})
export class SpikeGrid {
  readonly columns: GridColumnDef<Person>[] = [
    {
      id: 'name',
      header: 'Name',
      columns: [
        { accessorKey: 'firstName', header: 'First name', size: 140 },
        { accessorKey: 'lastName', header: 'Last name', size: 140 },
      ],
    },
    {
      id: 'details',
      header: 'Details',
      columns: [
        { accessorKey: 'age', header: 'Age', size: 100, meta: { dataType: 'number' } },
        { accessorKey: 'city', header: 'City', size: 140 },
      ],
    },
    { accessorKey: 'joined', header: 'Joined', size: 140 },
  ];
  readonly data: Person[] = Array.from({ length: 12 }, (_, i) => ({
    id: String(i + 1),
    firstName: `First${i + 1}`,
    lastName: `Last${i + 1}`,
    age: 20 + i,
    city: cities[i % cities.length]!,
    joined: `2024-0${(i % 9) + 1}-1${i % 9}`,
  }));
  readonly getRowId = (p: Person) => p.id;
  readonly order = signal('');
}
