import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Columns with `columns: [...]` become header groups. Drag a child header:
// it only moves among its siblings. Drag a group header: the whole group moves.
@Component({
  selector: 'gw-ex-grouped-columns',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="420" aria-label="Employees"
      [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class GroupedColumns {
  protected readonly columns = groupedPersonColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
