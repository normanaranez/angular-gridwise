import { ChangeDetectionStrategy, Component, input, linkedSignal, output, signal } from '@angular/core';
import { DataGrid, DataGridDetail, type GridColumnDef } from '@gridwise/angular';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'status', header: 'Status', size: 120 },
];

@Component({
  selector: 'gw-ex-edit-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form style="display: flex; gap: 12px; align-items: end; flex-wrap: wrap; font-size: 13px" (submit)="submit($event)">
      <label style="display: grid; gap: 4px">
        Title
        <input [value]="title()" (input)="title.set($any($event.target).value)"
          style="padding: 4px 6px; border: 1px solid #94a3b8; border-radius: 4px" />
      </label>
      <label style="display: grid; gap: 4px">
        Status
        <select (change)="status.set($any($event.target).value)" style="padding: 4px 6px">
          <option value="active" [selected]="status() === 'active'">Active</option>
          <option value="on-leave" [selected]="status() === 'on-leave'">On leave</option>
          <option value="inactive" [selected]="status() === 'inactive'">Inactive</option>
        </select>
      </label>
      <button type="submit" style="padding: 4px 12px; border: 1px solid #94a3b8; border-radius: 4px">Save</button>
    </form>
  `,
})
export class EditPanel {
  readonly person = input.required<Person>();
  readonly save = output<Person>();
  protected readonly title = linkedSignal(() => this.person().title);
  protected readonly status = linkedSignal<Person['status']>(() => this.person().status);

  protected submit(e: Event): void {
    e.preventDefault();
    this.save.emit({ ...this.person(), title: this.title(), status: this.status() });
  }
}

// A form in the panel. Typing here never triggers grid shortcuts, and Escape returns to the row.
@Component({
  selector: 'gw-ex-master-detail-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridDetail, EditPanel],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="rows()"
      [getRowId]="getRowId" [height]="420">
      <ng-template gwDetail let-row>
        <gw-ex-edit-panel [person]="row.original" (save)="onSave($event)" />
      </ng-template>
    </gw-data-grid>
  `,
})
export class MasterDetailForm {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly rows = signal(people(100));
  protected readonly getRowId = (r: Person) => r.id;

  protected onSave(next: Person): void {
    this.rows.update((prev) => prev.map((r) => (r.id === next.id ? next : r)));
  }
}
