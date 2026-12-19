import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridConfig, type GridView, type SidebarOptions } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allToolbarControls } from './toolbar';

const data = people(500);

const columnOrder = personColumns.map((c) => ('accessorKey' in c ? String(c.accessorKey) : String(c.id)));
const base = {
  version: 1,
  columnOrder,
  columnSizing: {},
  columnVisibility: {},
  columnPinning: { left: [], right: [] },
  sorting: [],
  columnFilters: [],
  alignment: {},
};

// Built-in views are read-only; users can save their own from the Views tab.
const views: GridView[] = [
  {
    id: 'top-earners',
    name: 'Top earners',
    readOnly: true,
    config: { ...base, sorting: [{ id: 'salary', desc: true }], columnVisibility: { email: false, age: false } },
  },
  {
    id: 'engineering',
    name: 'Engineering',
    readOnly: true,
    config: { ...base, columnFilters: [{ id: 'department', value: { kind: 'set', values: ['Engineering'] } }] },
  },
];

@Component({
  selector: 'gw-ex-saved-views',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [columns]="columns" [data]="data" [getRowId]="getRowId"
      [height]="460" [views]="views" storageKey="views-example" [sidebar]="sidebar" [initialConfig]="initialConfig" />
  `,
})
export class SavedViews {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly views = views;
  protected readonly sidebar: SidebarOptions = { tabs: ['views', 'columns', 'filters'], defaultTab: 'views' };
  protected readonly initialConfig: Partial<GridConfig> = { sidebarOpen: true };
}
