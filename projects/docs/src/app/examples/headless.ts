import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectDataGrid } from '@gridwise/angular/headless';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';

const data = people(20);

// `injectDataGrid` gives you the same state, persistence, sorting and filtering
// with your own markup. Here: a plain <table>.
@Component({
  selector: 'gw-ex-headless',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="overflow-x-auto">
      <input type="search" placeholder="Search…" aria-label="Search"
        class="mb-2 rounded-md border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        [value]="grid.config.globalFilter ?? ''" (input)="grid.actions.setGlobalFilter($any($event.target).value)" />
      <table class="w-full text-sm">
        <thead>
          <tr>
            @for (col of grid.table.getVisibleLeafColumns(); track col.id) {
              <th class="border-b p-2 text-start" [attr.aria-sort]="ariaSort(col.getIsSorted())">
                <button type="button" (click)="col.getToggleSortingHandler()?.($event)">
                  {{ grid.getLabel(col.id) }} {{ col.getIsSorted() === 'asc' ? '▲' : col.getIsSorted() === 'desc' ? '▼' : '' }}
                </button>
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of grid.rows; track row.id) {
            <tr class="odd:bg-zinc-50 dark:odd:bg-zinc-900">
              @for (cell of row.getVisibleCells(); track cell.id) {
                <td class="p-2">{{ text(cell.getValue()) }}</td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class Headless {
  protected readonly grid = injectDataGrid<Person>(() => ({
    columns: personColumns.slice(0, 6),
    data,
    getRowId: (r) => r.id,
    storageKey: 'headless',
  }));

  protected ariaSort(sorted: false | 'asc' | 'desc'): string {
    return sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none';
  }

  protected text(v: unknown): string {
    return String(v ?? '');
  }
}
