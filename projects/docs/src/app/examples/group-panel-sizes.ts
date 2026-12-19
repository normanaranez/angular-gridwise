import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, type DataGridProps, type GridColumnDef, type GridConfig } from '@gridwise/angular';
import { people, type Person } from './mock-api';

const data = people(300);
type Size = NonNullable<DataGridProps<Person>['groupPanelSize']>;

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', size: 140 },
  { accessorKey: 'lastName', header: 'Last name', size: 140 },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'country', header: 'Country' },
  { accessorKey: 'title', header: 'Title' },
];

// `groupPanelSize` scales the chips, the hint and the buttons; `groupPanelHeight` is the bar's minimum height.
@Component({
  selector: 'gw-ex-group-panel-sizes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div>
      <div class="mb-2 flex flex-wrap gap-2">
        <select aria-label="Group panel size" [class]="select" (change)="size.set($any($event.target).value)">
          @for (s of sizes; track s) {
            <option [value]="s" [selected]="size() === s">{{ s }}</option>
          }
        </select>
        <select aria-label="Group panel height" [class]="select" (change)="height.set(+$any($event.target).value)">
          @for (h of heights; track h) {
            <option [value]="h" [selected]="height() === h">{{ h }}px</option>
          }
        </select>
      </div>
      <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="360" [showGroupPanel]="true"
        [groupPanelSize]="size()" [groupPanelHeight]="height()" [initialConfig]="initialConfig" />
    </div>
  `,
})
export class GroupPanelSizes {
  protected readonly select = 'rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900';
  protected readonly sizes: Size[] = ['small', 'medium', 'large'];
  protected readonly heights = [40, 56, 72];
  protected readonly size = signal<Size>('large');
  protected readonly height = signal(56);
  protected readonly columns = columns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly initialConfig: Partial<GridConfig> = { grouping: ['department', 'country'] };
}
