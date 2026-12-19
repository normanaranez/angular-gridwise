import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, DataGridErrorState, type GridColumnDef } from '@gridwise/angular';
import { personColumns } from './columns';
import { createFetchPeople, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// Half of the requests fail. Failed pages show a retry button; a broken cell
// renderer only breaks its own cell.
const flakyFetch = createFetchPeople({ failureRate: 0.5 });

const columns: GridColumnDef<Person>[] = [
  ...personColumns,
  {
    id: 'fragile',
    header: 'Fragile cell',
    cell: ({ row }) => {
      if (row.original.rating < 2) throw new Error('Cannot render low ratings');
      return `★ ${row.original.rating}`;
    },
  },
];

@Component({
  selector: 'gw-ex-error-handling',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridErrorState],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [fetchPage]="fetchPage"
      [getRowId]="getRowId" [height]="420" (renderError)="onRenderError($event)">
      <ng-template gwErrorState let-error let-retry="retry">
        <div role="alert" class="text-center">
          <p class="mb-2">{{ message(error) }}</p>
          <button type="button" class="rounded-md border px-3 py-1" (click)="retry()">Try again</button>
        </div>
      </ng-template>
    </gw-data-grid>
  `,
})
export class ErrorHandling {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly fetchPage = flakyFetch;
  protected readonly getRowId = (r: Person) => r.id;

  protected onRenderError(e: { error: unknown; info: { rowId: string; columnId: string } }): void {
    console.warn('cell failed', e.info, e.error);
  }

  protected message(error: unknown): string {
    return error instanceof Error ? error.message : 'Something went wrong.';
  }
}
