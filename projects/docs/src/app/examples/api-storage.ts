import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type StorageAdapter } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// A storage adapter can be async: save layouts to your backend per user.
// This one fakes a REST API with a 300 ms delay.
const fakeServer = new Map<string, string>();
const apiStorage: StorageAdapter = {
  async get(key) {
    await new Promise((r) => setTimeout(r, 300));
    return fakeServer.get(key) ?? null;
  },
  async set(key, value) {
    await new Promise((r) => setTimeout(r, 300));
    fakeServer.set(key, value);
  },
  async remove(key) {
    fakeServer.delete(key);
  },
};

@Component({
  selector: 'gw-ex-api-storage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="420" [storage]="storage"
      storageKey="user-42:people" [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class ApiStorage {
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly storage = apiStorage;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
