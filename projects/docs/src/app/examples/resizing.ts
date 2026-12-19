import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Drag a header's edge to resize. Double-click the edge to fit the content.
// "Size columns to fit" stretches or shrinks the columns to the grid's width.
// Resizing a group spreads the change over its children.
@Component({
  selector: 'gw-ex-resizing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div>
      <div class="mb-2 flex gap-2">
        <button type="button" class="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700" (click)="grid().autosizeColumns()">
          Autosize all columns
        </button>
        <button type="button" class="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700" (click)="grid().sizeColumnsToFit()">
          Size columns to fit
        </button>
      </div>
      <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="400"
        [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
    </div>
  `,
})
export class Resizing {
  protected readonly grid = viewChild.required<DataGrid<Person>>(DataGrid);
  protected readonly columns = groupedPersonColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
