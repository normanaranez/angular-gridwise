import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type SidebarOptions, type ToolbarControls as ToolbarControlsOptions } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';

const data = people(200);

// Only search shows by default. Turn on the controls you want; leave out the rest.
@Component({
  selector: 'gw-ex-toolbar-controls',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="360"
      [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class ToolbarControls {
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls: ToolbarControlsOptions = { search: true, undoRedo: true, density: true, export: true, shortcuts: true };
  protected readonly sidebar: SidebarOptions = { columns: true, filters: true, views: true };
}
