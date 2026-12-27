import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(500);

// Drag across cells (or Shift+arrows) to select a range, then Ctrl/Cmd+C.
// The copy is tab-separated, so it pastes straight into Excel or Sheets.
@Component({
  selector: 'gw-ex-cell-range',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="420" [cellSelection]="true"
      [copyHeaders]="true" [showSelectionSummary]="true" [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class CellRange {
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
