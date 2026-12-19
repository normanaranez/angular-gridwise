import { ChangeDetectionStrategy, Component, computed, input, resource } from '@angular/core';
import { DataGrid, DataGridDetail, type GridColumnDef } from '@gridwise/angular';
import { currency, fetchOrders, people, type Order, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const usd = currency();
const customers = people(300);

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'city', header: 'City' },
  { accessorKey: 'status', header: 'Status', size: 120 },
];

const orderColumns: GridColumnDef<Order>[] = [
  { accessorKey: 'date', header: 'Date', meta: { dataType: 'date' } },
  { accessorKey: 'product', header: 'Product', size: 180 },
  { accessorKey: 'quantity', header: 'Qty', size: 80, meta: { dataType: 'number' } },
  { accessorKey: 'total', header: 'Total', meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
];

/** Loads its own data when it's created: panels only render while their row is on screen. */
@Component({
  selector: 'gw-ex-customer-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div style="display: grid; grid-template-columns: 220px 1fr; gap: 16px">
      <dl style="margin: 0; font-size: 13px; display: grid; gap: 4px">
        <dt style="font-weight: 600">Email</dt>
        <dd style="margin: 0">{{ person().email }}</dd>
        <dt style="font-weight: 600">Title</dt>
        <dd style="margin: 0">{{ person().title }}</dd>
        <dt style="font-weight: 600">Joined</dt>
        <dd style="margin: 0">{{ person().joined }}</dd>
      </dl>
      @if (!orders.hasValue()) {
        <p style="margin: 0; font-size: 13px">Loading orders…</p>
      } @else if (orders.value().length === 0) {
        <p style="margin: 0; font-size: 13px">No orders yet.</p>
      } @else {
        <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [aria-label]="label()" [columns]="orderColumns"
          [data]="orders.value()" [getRowId]="getOrderId" [height]="gridHeight()" />
      }
    </div>
  `,
})
export class CustomerDetail {
  readonly person = input.required<Person>();
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly orderColumns = orderColumns;
  protected readonly getOrderId = (o: Order) => o.id;
  // Keyed on the id, so a refreshed row object doesn't refetch; a resource drops a stale response itself.
  protected readonly orders = resource({ params: () => this.person().id, loader: ({ params }) => fetchOrders(params) });
  protected readonly label = computed(() => `Orders of ${this.person().firstName} ${this.person().lastName}`);
  protected readonly gridHeight = computed(() => Math.min(220, 40 + (this.orders.value()?.length ?? 0) * 36));
}

// Click the arrow, or press Alt+Enter on any cell, to open a row. Tab moves into the open
// panel, and Escape brings you back to the row. The panel can hold anything, here a nested grid.
@Component({
  selector: 'gw-ex-master-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridDetail, CustomerDetail],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
      [getRowId]="getRowId" [height]="480">
      <ng-template gwDetail let-row>
        <gw-ex-customer-detail [person]="row.original" />
      </ng-template>
    </gw-data-grid>
  `,
})
export class MasterDetail {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly data = customers;
  protected readonly getRowId = (r: Person) => r.id;
}
