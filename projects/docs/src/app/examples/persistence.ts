import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, localStorageAdapter } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);
const storage = localStorageAdapter('docs');

// Move, resize, sort or filter, then reload the page: the layout comes back.
// Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z undo and redo layout changes.
@Component({
  selector: 'gw-ex-persistence',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="420" [storage]="storage"
      storageKey="persistence-example" [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class Persistence {
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly storage = storage;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
