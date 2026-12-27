import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type DateFilterPreset, type GridConfig } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(2000);

// Text, number, date and set filters are picked from `meta.filterType`
// or `meta.dataType`. Floating filters add a quick-filter row under the headers,
// and `[filterConditions]="2"` lets a column filter by two conditions.
// `[dateFilterPresets]` chooses the date presets.
@Component({
  selector: 'gw-ex-filtering',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
      [getRowId]="getRowId" [height]="460" [floatingFilters]="true" [filterConditions]="2"
      [dateFilterPresets]="dateFilterPresets" [initialConfig]="initialConfig" />
  `,
})
export class Filtering {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly dateFilterPresets: DateFilterPreset[] = ['today', 'last30Days', 'lastMonth', 'thisYear', 'lastYear'];
  protected readonly initialConfig: Partial<GridConfig> = {
    columnFilters: [{ id: 'age', value: { kind: 'number', op: 'greaterThanOrEqual', value: 40 } }],
  };
}
