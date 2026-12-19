import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, DataGridDetail, type GridColumnDef } from '@gridwise/angular';
import { currency, ordersFor, people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const usd = currency();
const rows = people(100).map((p) => ({ ...p, orderCount: ordersFor(p.id).length }));
type Row = Person & { orderCount: number };

const columns: GridColumnDef<Row>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'orderCount', header: 'Orders', size: 100, meta: { dataType: 'number' } },
];

// One panel at a time, only for people with orders, at a fixed height that scrolls inside.
@Component({
  selector: 'gw-ex-master-detail-single',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridDetail],
  template: `
    <div style="display: grid; gap: 8px">
      <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
        [getRowId]="getRowId" [height]="400" detailExpandMode="single" [detailHeight]="140" [hasDetail]="hasDetail"
        (detailExpandedChange)="last.set((($event.expanded ? 'Opened ' : 'Closed ') + $event.row.firstName + ' ' + $event.row.lastName))">
        <ng-template gwDetail let-row>
          <ul style="margin: 0; padding-inline-start: 18px; font-size: 13px">
            @for (o of ordersFor(row.original.id); track o.id) {
              <li>{{ o.date }}: {{ o.quantity }} × {{ o.product }} ({{ usd.format(o.total) }})</li>
            }
          </ul>
        </ng-template>
      </gw-data-grid>
      <p style="margin: 0; font-size: 13px" aria-live="polite">{{ last() || 'Rows without orders have no arrow.' }}</p>
    </div>
  `,
})
export class MasterDetailSingle {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly data = rows;
  protected readonly getRowId = (r: Row) => r.id;
  protected readonly hasDetail = (r: Row) => r.orderCount > 0;
  protected readonly ordersFor = ordersFor;
  protected readonly usd = usd;
  protected readonly last = signal('');
}
