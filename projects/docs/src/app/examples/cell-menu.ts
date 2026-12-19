import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type ContextMenuParams } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(200);

// Right-click a cell (or press Shift+F10 on it). The menu is extended with one item of our own.
const items = ({ kind, row, defaultItems }: ContextMenuParams<Person>) =>
  kind === 'cell' && row
    ? [
        ...defaultItems,
        { id: 'email', label: `Email ${row.original.firstName}`, separatorBefore: true, onSelect: () => window.open(`mailto:${row.original.email}`) },
      ]
    : defaultItems;

@Component({
  selector: 'gw-ex-cell-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="420" [cellContextMenu]="true"
      [getContextMenuItems]="items" [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class CellMenu {
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly items = items;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
