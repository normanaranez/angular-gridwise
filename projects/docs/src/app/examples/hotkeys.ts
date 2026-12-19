import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type HotkeysOptions } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Rebind or disable any shortcut. Press ? inside the grid to see the list.
@Component({
  selector: 'gw-ex-hotkeys',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data" [getRowId]="getRowId"
      [height]="420" [cellSelection]="true" [hotkeys]="hotkeys" />
  `,
})
export class Hotkeys {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly hotkeys: HotkeysOptions = { bindings: { toggleSidebar: 'Mod+Shift+S', export: null } };
}
