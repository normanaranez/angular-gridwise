import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(500);

// Click a row to select it, Ctrl/Cmd+click to toggle, Shift+click for a range.
// Inactive employees can't be selected.
@Component({
  selector: 'gw-ex-row-selection',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div>
      <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
        [getRowId]="getRowId" [height]="400" selectionMode="multiple" [checkboxSelection]="true"
        [isRowSelectable]="isRowSelectable" (selectionChange)="selected.set($event.selectedRows)" />
      <p class="mt-2 text-sm text-zinc-600 dark:text-zinc-400" aria-live="polite">{{ summary() }}</p>
    </div>
  `,
})
export class RowSelection {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly isRowSelectable = (r: Person) => r.status !== 'inactive';
  protected readonly selected = signal<Person[]>([]);
  protected readonly summary = computed(() => {
    const s = this.selected();
    const names = s.slice(0, 3).map((p) => p.firstName).join(', ');
    return `${s.length} selected${s.length > 0 ? `: ${names}${s.length > 3 ? '…' : ''}` : ''}`;
  });
}
