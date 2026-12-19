import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type ContextMenuItem, type ContextMenuParams } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Return the menu you want: keep `defaultItems`, drop some, or add your own.
// Open the header menu with the ⋮ button, Shift+F10 or the context-menu key.
function getContextMenuItems(params: ContextMenuParams<Person>): ContextMenuItem[] {
  return [
    ...params.defaultItems,
    {
      id: 'copy-id',
      label: `Copy column id “${params.columnId}”`,
      separatorBefore: true,
      onSelect: () => void navigator.clipboard.writeText(params.columnId),
    },
  ];
}

@Component({
  selector: 'gw-ex-header-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
      [getRowId]="getRowId" [height]="420" [getContextMenuItems]="getContextMenuItems" />
  `,
})
export class HeaderMenu {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly getContextMenuItems = getContextMenuItems;
}
