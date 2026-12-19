import { ChangeDetectionStrategy, Component, signal, viewChild, type AfterViewInit } from '@angular/core';
import { DataGrid, type GridView, type SidebarOptions, type SidebarTab } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';

const data = people(300);
const panels: { tab: SidebarTab; label: string }[] = [
  { tab: 'columns', label: 'Columns' },
  { tab: 'filters', label: 'Filters' },
  { tab: 'views', label: 'Views' },
];

// The grid shows no toolbar and no sidebar buttons: every control here is the app's own, calling the grid's methods.
@Component({
  selector: 'gw-ex-external-controls',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div>
      <div class="mb-2 flex flex-wrap items-center gap-2">
        <input type="search" aria-label="Search people" placeholder="Search people…"
          class="w-48 rounded-md border border-zinc-300 bg-transparent px-2.5 py-1 text-sm dark:border-zinc-700"
          (input)="grid().setSearch($any($event.target).value)" />
        @for (p of panels; track p.tab) {
          <button type="button" [class]="btn" (click)="grid().openSidebar(p.tab)">{{ p.label }}</button>
        }
        <button type="button" [class]="btn" [disabled]="!state().canUndo" (click)="grid().undo()">Undo</button>
        <button type="button" [class]="btn" [disabled]="!state().canRedo" (click)="grid().redo()">Redo</button>
        <select aria-label="Saved view" class="rounded-md border border-zinc-300 bg-transparent px-2 py-1 text-sm dark:border-zinc-700"
          (change)="applyView($any($event.target).value)">
          <!-- [selected] per option, not [value] on the select: a new view's option renders after the select's value is set. -->
          <option value="" [selected]="!state().activeViewId">No view</option>
          @for (v of state().views; track v.id) {
            <option [value]="v.id" [selected]="v.id === state().activeViewId">{{ v.name }}</option>
          }
        </select>
        <button type="button" [class]="btn" (click)="saveView()">Save view</button>
        <button type="button" [class]="btn" (click)="grid().exportData({ format: 'csv' })">Export CSV</button>
        <button type="button" [class]="btn" (click)="grid().openShortcuts()">Shortcuts</button>
      </div>
      <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="400" [showToolbar]="false"
        [sidebar]="sidebar" (configChange)="sync()" />
    </div>
  `,
})
export class ExternalControls implements AfterViewInit {
  protected readonly grid = viewChild.required<DataGrid<Person>>(DataGrid);
  protected readonly btn =
    'rounded-md border border-zinc-300 px-2.5 py-1 text-sm hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800';
  protected readonly panels = panels;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly sidebar: SidebarOptions = { buttons: false, tabs: ['columns', 'filters', 'views'] };
  // What the controls show, copied from the grid whenever the layout or the views change.
  protected readonly state = signal({ canUndo: false, canRedo: false, views: [] as GridView[], activeViewId: '' });

  ngAfterViewInit(): void {
    this.sync();
  }

  protected sync(): void {
    const api = this.grid();
    this.state.set({ canUndo: api.canUndo(), canRedo: api.canRedo(), views: api.views.state.views, activeViewId: api.views.activeView?.id ?? '' });
  }

  protected applyView(id: string): void {
    if (id) this.grid().views.apply(id);
    this.sync();
  }

  protected saveView(): void {
    this.grid().views.saveAsNew(`View ${this.state().views.length + 1}`);
    this.sync();
  }
}
