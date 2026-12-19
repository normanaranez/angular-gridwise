import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, type ConfigChangeMeta, type GridConfig } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Fully controlled: the config lives in your state, and every change comes
// through `configChangeDetail` with a description of what changed.
@Component({
  selector: 'gw-ex-controlled-config',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, JsonPipe],
  template: `
    <div class="grid gap-3 lg:grid-cols-[1fr_280px]">
      <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data"
        [getRowId]="getRowId" [height]="420" [config]="config()" (configChangeDetail)="onChange($event)" />
      <div class="text-xs">
        <p class="mb-1 font-semibold">Last change: {{ last() || '—' }}</p>
        <pre class="h-[390px] overflow-auto rounded bg-zinc-100 p-2 dark:bg-zinc-900">{{ config() | json }}</pre>
      </div>
    </div>
  `,
})
export class ControlledConfig {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly config = signal<GridConfig | undefined>(undefined);
  protected readonly last = signal('');

  protected onChange(e: { config: GridConfig; change: ConfigChangeMeta }): void {
    this.config.set(e.config);
    this.last.set(e.change.type);
  }
}
