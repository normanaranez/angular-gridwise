import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(1000);

// Exports use the current column order, visibility, sorting and filters.
// Grouped headers become merged cells in Excel. Use the toolbar's Export menu
// or call `exportData` on the grid. `[exportDefaults]` names the file and the sheet for both.
@Component({
  selector: 'gw-ex-export',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div>
      <div class="mb-2 flex gap-2">
        <button type="button" [class]="button" (click)="grid().exportData({ format: 'csv' })">Download CSV</button>
        <button type="button" [class]="button" (click)="grid().exportData({ format: 'xlsx' })">Download Excel</button>
        <button type="button" [class]="button" (click)="grid().exportData({ format: 'csv', columns: ['lastName', 'salary'], csvDelimiter: ';', csvDecimal: ',' })">Download names and salaries</button>
      </div>
      <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="400" selectionMode="multiple"
        [toolbarControls]="toolbarControls" [sidebar]="sidebar" [exportDefaults]="exportDefaults" />
    </div>
  `,
})
export class Export {
  protected readonly grid = viewChild.required<DataGrid<Person>>(DataGrid);
  protected readonly button =
    'rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800';
  protected readonly columns = groupedPersonColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly exportDefaults = { fileName: 'people', sheetName: 'People' };
}
