import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridColumnDef } from '@gridwise/angular';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// "ID" is locked: it can't be moved and nothing can be dropped before it.
// Keyboard: focus a header, press Space, move with the arrows, Space to drop.
const columns: GridColumnDef<Person>[] = [{ accessorKey: 'id', header: 'ID', size: 90, meta: { lockPosition: true } }, ...groupedPersonColumns];

@Component({
  selector: 'gw-ex-drag-and-drop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
      [getRowId]="getRowId" [height]="420" (columnOrderChange)="moved($event)" />
  `,
})
export class DragAndDrop {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;

  protected moved({ columnOrder, columnId }: { columnOrder: string[]; columnId: string }): void {
    console.info('moved', columnId, columnOrder);
  }
}
