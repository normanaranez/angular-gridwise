import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, type CellEditParams, type GridColumnDef } from '@gridwise/angular';
import { allSidebarTabs, allToolbarControls } from './toolbar';

interface Task {
  id: string;
  task: string;
  owner: string;
  status: string;
  hours: number;
}

const columns: GridColumnDef<Task>[] = [
  { accessorKey: 'task', header: 'Task', size: 220, meta: { editable: true } },
  { accessorKey: 'owner', header: 'Owner', meta: { editable: true } },
  { accessorKey: 'status', header: 'Status', meta: { editable: true, editor: 'select', editorOptions: ['To do', 'Doing', 'Done'].map((s) => ({ label: s, value: s })) } },
  { accessorKey: 'hours', header: 'Hours', meta: { dataType: 'number', editable: true } },
];

const initial: Task[] = Array.from({ length: 14 }, (_, i) => ({
  id: `t${i + 1}`,
  task: ['Design review', 'Write tests', 'Fix login bug', 'Update docs', 'Release notes', 'Plan sprint', 'Triage issues'][i % 7] as string,
  owner: i < 2 ? 'Ana' : '',
  status: i === 0 ? 'Doing' : 'To do',
  hours: i < 2 ? (i ? 3 : 2) : 0,
}));

// Select a cell (or a block), then drag the small square at its corner down or across to copy it.
// 'series' makes numbers and dates go on: select the hours 2 and 3 and drag to get 4, 5, 6.
// Ctrl/Cmd+D fills the selection down from its first row. Ctrl/Cmd+Z undoes a whole fill.
@Component({
  selector: 'gw-ex-fill-handle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="rows()" [getRowId]="getRowId" [height]="420" fillHandle="series"
      [onCellsEdit]="onCellsEdit" [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class FillHandle {
  protected readonly columns = columns;
  protected readonly rows = signal(initial);
  protected readonly getRowId = (r: Task) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly onCellsEdit = (edits: CellEditParams<Task>[]) =>
    this.rows.update((prev) =>
      prev.map((r) => {
        const mine = edits.filter((e) => e.rowId === r.id);
        return mine.length ? mine.reduce((acc, e) => ({ ...acc, [e.columnId]: e.newValue }), r) : r;
      }),
    );
}
