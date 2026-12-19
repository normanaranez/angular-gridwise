import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridColumnDef, type GridConfig } from '@gridwise/angular';
import { allPeople, METRIC_COUNT, type Person } from './mock-api';
import { personColumns } from './columns';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// 100,000 rows × 49 columns. Only the visible rows *and* columns are rendered.
const metricColumns: GridColumnDef<Person>[] = Array.from({ length: METRIC_COUNT }, (_, i) => ({
  id: `m${i + 1}`,
  accessorFn: (row: Person) => row[`m${i + 1}`],
  header: `Metric ${i + 1}`,
  size: 110,
  meta: { dataType: 'number' as const },
}));

const columns = [...personColumns, ...metricColumns];
const data = allPeople();

@Component({
  selector: 'gw-ex-virtualization',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
      [getRowId]="getRowId" [height]="520" [initialConfig]="initialConfig" />
  `,
})
export class Virtualization {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly initialConfig: Partial<GridConfig> = { columnPinning: { left: ['firstName'], right: [] } };
}
