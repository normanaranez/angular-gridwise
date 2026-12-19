import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, type CellEditParams, type GridColumnDef } from '@gridwise/angular';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const STATUSES = [
  { label: 'Active', value: 'active' },
  { label: 'On leave', value: 'on-leave' },
  { label: 'Inactive', value: 'inactive' },
];

const columns: GridColumnDef<Person>[] = [
  {
    accessorKey: 'firstName',
    header: 'First name',
    meta: { editable: true, validate: (v) => (String(v ?? '').trim() ? null : 'First name is required') },
  },
  { accessorKey: 'lastName', header: 'Last name', meta: { editable: true } },
  { accessorKey: 'title', header: 'Title', meta: { editable: true } },
  { accessorKey: 'status', header: 'Status', meta: { editable: true, editor: 'select', editorOptions: STATUSES } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date', editable: true } },
];

// Row editing: every editable cell of the row opens at once. Tab moves between them without
// saving, Enter saves the whole row as one batch, Escape discards it. Leaving the row saves it.
@Component({
  selector: 'gw-ex-row-editing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div style="display: grid; gap: 8px">
      <gw-data-grid [columns]="columns" [data]="rows()" [getRowId]="getRowId" [height]="380" editMode="row"
        [onCellsEdit]="onCellsEdit" [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
      <p style="margin: 0; font-size: 13px" aria-live="polite">{{ last() ? 'Last saved row: ' + last() : 'Edit a row and press Enter to save it.' }}</p>
    </div>
  `,
})
export class RowEditing {
  protected readonly columns = columns;
  protected readonly rows = signal(people(50));
  protected readonly last = signal('');
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;

  protected readonly onCellsEdit = (edits: CellEditParams<Person>[]) => {
    this.rows.update((prev) =>
      prev.map((r) => {
        const mine = edits.filter((e) => e.rowId === r.id);
        return mine.length ? mine.reduce((acc, e) => ({ ...acc, [e.columnId]: e.newValue }), r) : r;
      }),
    );
    this.last.set(edits.map((e) => `${e.columnId}: ${String(e.oldValue)} → ${String(e.newValue)}`).join(', '));
  };
}
