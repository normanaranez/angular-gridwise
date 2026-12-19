import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridConfig } from '@gridwise/angular';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(500);

// Pinned columns stay put while the middle scrolls sideways. Pinning a child
// pins its whole group. Use the header menu or Ctrl/Cmd+Shift+P to cycle.
@Component({
  selector: 'gw-ex-pinning',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div style="max-width: 760px">
      <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
        [getRowId]="getRowId" [height]="420" [initialConfig]="initialConfig" />
    </div>
  `,
})
export class Pinning {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = groupedPersonColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly initialConfig: Partial<GridConfig> = { columnPinning: { left: ['firstName', 'lastName'], right: ['joined'] } };
}
