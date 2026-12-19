import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { DataGrid, type SelectionState } from '@gridwise/angular';
import { personColumns } from './columns';
import { fetchPeople, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// "Select all" on an infinite grid selects every row on the server, not only the
// loaded ones. The selection is stored as "all, except these ids".
@Component({
  selector: 'gw-ex-select-across-pages',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, JsonPipe],
  template: `
    <div>
      <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [fetchPage]="fetchPage"
        [getRowId]="getRowId" [height]="400" selectionMode="multiple" [checkboxSelection]="true"
        (selectionChange)="selection.set($event.selection)" />
      <pre class="mt-2 overflow-x-auto rounded bg-zinc-100 p-2 text-xs dark:bg-zinc-900">{{ selection() | json }}</pre>
    </div>
  `,
})
export class SelectAcrossPages {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly fetchPage = fetchPeople;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly selection = signal<SelectionState | null>(null);
}
