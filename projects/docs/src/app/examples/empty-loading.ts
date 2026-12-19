import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, DataGridEmptyState } from '@gridwise/angular';
import { personColumns } from './columns';
import { createFetchPeople, people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const slowFetch = createFetchPeople({ latency: 2500 });
const data = people(50);
const empty: Person[] = [];

type Mode = 'rows' | 'empty' | 'slow';

// Custom empty and loading states. "Slow" shows skeleton rows while the first page loads.
@Component({
  selector: 'gw-ex-empty-loading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridEmptyState],
  template: `
    <div>
      <div class="mb-2 flex gap-2 text-sm" role="radiogroup" aria-label="Data">
        @for (m of modes; track m) {
          <label class="flex items-center gap-1">
            <input type="radio" name="empty-mode" [checked]="mode() === m" (change)="mode.set(m)" /> {{ m }}
          </label>
        }
      </div>
      <!-- A fresh grid per mode, like React's key: switching between data and fetchPage starts over. -->
      @for (m of [mode()]; track m) {
        @if (m === 'slow') {
          <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [fetchPage]="slowFetch"
            [getRowId]="getRowId" [height]="360">
            <ng-template gwEmptyState><p>No people here yet. Invite your team to get started.</p></ng-template>
          </gw-data-grid>
        } @else {
          <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns"
            [data]="m === 'rows' ? data : empty" [getRowId]="getRowId" [height]="360">
            <ng-template gwEmptyState><p>No people here yet. Invite your team to get started.</p></ng-template>
          </gw-data-grid>
        }
      }
    </div>
  `,
})
export class EmptyLoading {
  protected readonly modes: readonly Mode[] = ['rows', 'empty', 'slow'];
  protected readonly mode = signal<Mode>('empty');
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly slowFetch = slowFetch;
  protected readonly data = data;
  protected readonly empty = empty;
  protected readonly getRowId = (r: Person) => r.id;
}
